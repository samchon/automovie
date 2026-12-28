import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IRootCurves } from "../curve-writing/IRootCurves";
import { tellAt } from "../finding-placing/tellAt";
import { trackFrames } from "../frame-moving/trackFrames";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { standRoot } from "../piece-joining/standRoot";
import { linkFrame } from "../staging-reporting/linkFrame";
import type { ILooseRequest } from "./ILooseRequest";
import { looseLinks } from "./looseLinks";

/**
 * Tell how the links of a body move against the link that moves by itself and carries them, where
 * joints between both follow a finished movement.
 *
 * What carries a link is the root of a free body, or the link behind the last loose joint on the way
 * to it. Where the body is in the world changes nothing of that, so its root is taken to stand. Its
 * finished movement does not have to know the root.
 *
 * @param props.members What moves by itself in that time.
 * @param props.tell Takes the findings, each at the body.
 * @returns A movement for each link in the order of the rig, `null` for one that stands or is led.
 */
export function movesOfLoose(props: {
  readonly timed: ITimed;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly body: number;
  readonly members: readonly Pick<ILooseRequest.IMember, "part">[];
  readonly interval: IAutoMovieMotionInterval;
  readonly tell: IPasses["tell"];
}): readonly (IRootCurves | null)[] {
  const { timed, pieces, body, interval } = props;
  const { id, rig } = timed.staging.bodies[body]!;
  const own = props.members.filter(({ part }) => part.body === body);
  const loose: ReadonlySet<number> = new Set(
    own.flatMap(({ part }) => (part.loose === null
      ? []
      : looseLinks(rig, part.loose))),
  );

  // Each link with the one that carries it, or `null` when nothing between them moves or it is led.
  const carriers: number[] = [];
  const bends: boolean[] = [];
  for (const [link, { parent, count }] of rig.links.entries()) {
    const isLoose: boolean = loose.has(link);
    carriers.push(
      isLoose
        ? link
        : parent !== -1
          ? carriers[parent]!
          : own.some(({ part }) => part.loose === null)
            ? link
            : -1,
    );
    bends.push(!isLoose && parent !== -1 && (bends[parent]! || count > 0));
  }
  const moved: Map<number, number[]> = new Map();
  for (let link: number = 0; link < rig.links.length; ++link) {
    if (!bends[link] || carriers[link] === -1) continue;
    const carrier: number = carriers[link]!;
    let list: number[] | undefined = moved.get(carrier);
    if (list === undefined) {
      list = [];
      moved.set(carrier, list);
    }
    list.push(link);
  }
  const moves: (IRootCurves | null)[] = rig.links.map(() => null);
  if (moved.size === 0) return moves;

  const tell: IPasses["tell"] = tellAt(props, ["bodies", body]);
  const standing: readonly IAutoMovieResolvedPieces[] = standRoot(pieces, body);
  for (const [carrier, links] of moved) {
    const tracks: IAutoMovieStagingResult<readonly IRootCurves[]> = trackFrames(
      {
        timed,
        pieces: standing,
        frames: links.map((link) => linkFrame(body, link)),
        within: linkFrame(body, carrier),
        interval,
        name: `A link of ${id}`,
        tell,
      },
    );
    if (tracks.success)
      for (const [index, link] of links.entries())
      moves[link] =
      tracks.value[index]!;
    else tracks.errors.forEach((error) => tell({ ...error, segments: [] }));
  }
  return moves;
}
