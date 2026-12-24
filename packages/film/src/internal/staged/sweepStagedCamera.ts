import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieStagedSample,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsClearanceProof } from "@automovie/physics";

import type { ICameraLinks } from "./ICameraLinks";
import { earliestSweep } from "./earliestSweep";
import { placeCameraLinks } from "./placeCameraLinks";

/**
 * Move a ball of the camera along a straight line past the bodies of one
 * instant.
 *
 * The parameter of the proof is the way along the line, and the bodies rest. A
 * thing that is thinner than any step is therefore not passed through.
 *
 * @param ball Which ball of the links moves: the camera's own or a line of sight.
 * @param excluded Number of a body that does not count, or -1.
 * @param allowed Links that may stand in the way, as `body/link`. Absent, none.
 * @returns The first thing in the way. An obstacle is a link, `body/link`.
 */
export function sweepStagedCamera(
  links: ICameraLinks,
  { bodies }: Pick<IAutoMovieStagedSample, "bodies">,
  { from, to, ball, excluded, allowed }: {
    readonly from: IAutoMovieVector3;
    readonly to: IAutoMovieVector3;
    readonly ball: "camera" | "sight";
    readonly excluded: number;
    readonly allowed?: ReadonlySet<string>;
  },
): IAutoMovieCompilerFilm.ISweep {
  const asked: ICameraLinks["solids"] = links.solids.filter((
    { body, id },
  ): boolean =>
    body !== excluded && bodies[body]!.type === "present" && !allowed?.has(id));
  if (!asked.length) return { type: "clear" };
  const way: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(to, from);
  const length: number = AutoMovieGeometryVector3.length(way);
  const moving: number = links[ball];
  const answers: ReturnType<typeof AutoMoviePhysicsClearanceProof.prove> = AutoMoviePhysicsClearanceProof.prove(
    {
      bodies: links.bodies,
      domain: [{ from: 0, to: length }],
      pairs: asked.map(
        ({ link }): AutoMoviePhysicsClearanceProof.IPair => ({
          type: "apart",
          a: moving,
          b: link,
          gap: 0,
        }),
      ),
      slack: links.slack,
      resolution: Float64Array.of(links.slack),
      until: "first",
      most: MOST_PLACES,
      place: ([metres], out): void =>
        placeCameraLinks(
          links,
          metres === 0
            ? from
            : AutoMovieGeometryVector3.addScaled(from, way, metres! / length),
          bodies,
          out,
        ),
      vary: ([begin], [finish], out): void => {
        out.fill(0);
        out[3 * moving] = finish! - begin!;
      },
    },
  );
  if (!answers.success)
    return { type: "uncertain", interval: [0, 1], reason: answers.errors[0]!.reason };
  function share(metres: number): number {
    return length === 0 ? 0 : Math.min(1, metres / length);
  }
  return earliestSweep(answers.value.map((
    { type, spans, reason },
    i,
  ): IAutoMovieCompilerFilm.ISweep => {
    if (type === "clear") return { type };
    const obstacle: string = asked[i]!.id;
    const [span] = spans;
    if (!span?.worst) return { type: "uncertain", interval: span ? [share(span.from[0]!), share(span.to[0]!)] : [0, 1],
      reason: `${obstacle}: ${reason ?? "The distance is not decided within the tolerance."}` };
    return span.from[0] === 0 ? { type: "initial-overlap", obstacle } :
      { type: "hit", obstacle, safeFraction: share(span.from[0]!), unsafeFraction: share(span.worst.at[0]!) };
  }));
}

/** Places of the ball that a proof may try before it gives up. */
const MOST_PLACES: number = 100_000;
