import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { standCurve } from "../curve-writing/standCurve";
import { SHORTER } from "../least-work/SHORTER";
import { seenRates } from "../least-work/seenRates";
import { shiftRates } from "../least-work/shiftRates";
import { standRates } from "../least-work/standRates";
import { standingFrame } from "../least-work/standingFrame";
import type { ITimed } from "../leg-solving/ITimed";
import type { ILooseFollowed } from "../loose-running/ILooseFollowed";
import type { RateBound } from "../mass-movement/RateBound";
import { listBoundChain } from "../mass-movement/listBoundChain";
import { findPieces } from "../pose-joining/findPieces";
import type { IBoundChain } from "../staged-motion/IBoundChain";
import type { ILinkRates } from "../staged-motion/ILinkRates";
import { boundLinks } from "../staged-motion/boundLinks";
import { boundMotion } from "./boundMotion";
import { cutAtPartings } from "./cutAtPartings";

/** Bounds of some frames of one movement. */
interface IBoundFrames {
  /** Select the original placement for a sided reading of this movement. */
  readonly framePieces: ReturnType<typeof findPieces.prepare>["at"];

  /** Seconds at which a curve behind a frame that a rule makes has a knot. Those behind links are left to `frameBends`. */
  readonly knots: readonly number[];

  /** Bounds in the world of a frame, by its number, over a part without a knot. One on a loose part has none here. */
  readonly rates: (index: number, start: number, end: number) => RateBound;

  /**
   * Bound the place or the attitude of a frame as it is written, as `IFitProof.rates` does.
   *
   * @param apart Metres between the frame and the one that sees it at the begin of the part. Absent, a place
   *   that needs them has no bound.
   */
  readonly bound: (
    index: number,
    kind: "place" | "attitude",
    start: number,
    end: number,
    apart?: number,
  ) => Float64Array | null;
}

/**
 * Prepare to bound several frames of one movement, as another frame or the world sees them.
 *
 * All links of a body are bounded in one pass from its root outward, which every frame on them reads. Links
 * below the one that sees them move by the joints between both alone, so their pass begins there and
 * whatever carries the body does not count. Any other frame is bounded in the world together with the one that sees
 * it.
 *
 * The frames are asked in their order. A pass counts the links of the asked frame and of those behind it.
 */
export function boundFrames(
  timed: Pick<ITimed, "staging" | "schedule"> & Partial<Pick<ITimed, "tracks">>,
  pieces: readonly IAutoMovieResolvedPieces[],
  frames: readonly IAutoMovieResolvedFrame[],
  within: IAutoMovieResolvedFrame | null = null,
  loose?: Pick<ILooseFollowed, "bound">,
): IBoundFrames {
  const { staging } = timed;
  const cut = cutAtPartings(pieces);
  const indexOf = findPieces.prepare(cut);
  const { byBody } = indexOf;
  const placement = (body: number, second: number): IAutoMovieResolvedPieces | undefined =>
    indexOf.at(body, second, "right") ?? undefined;
  const asked: readonly IAutoMovieResolvedFrame[] = within === null ? frames : [...frames, within];
  const roots = new Map<number, boolean>();
  const written = (body: number): boolean => {
    let found = roots.get(body);
    if (found === undefined) {
      found = byBody.get(body)?.some((one) => one.place !== null && one.attitude !== null) ?? false;
      roots.set(body, found);
    }
    return found;
  };
  const stands: readonly (IAutoMovieRigidTransform | null)[] = asked.map((one) => standingFrame(staging, one, written));
  const ruled: readonly (ReturnType<typeof boundMotion>)[] = asked.map((one, index) =>
    one.type === "derived" && stands[index] === null ? boundMotion(timed, pieces, one) : null);

  /** What one pass over the links of a body has given over a part. */
  const known: Map<string, readonly ILinkRates[] | "shorter" | null> = new Map();
  const passOf = (
    name: string,
    { start, end }: IAutoMovieMotionInterval,
    chainOf: () => readonly IBoundChain[] | null,
  ): readonly ILinkRates[] | "shorter" | null => {
    const key: string = `${name}/${start}/${end}`;
    let rows = known.get(key);
    if (rows === undefined) {
      const chain: readonly IBoundChain[] | null = chainOf();
      rows = chain && (boundLinks(chain, { start, end }, true) ?? "shorter");
      known.set(key, rows);
    }
    return rows;
  };
  const rowOf = (
    rows: readonly ILinkRates[] | "shorter" | null,
    { link, transform }: IAutoMovieResolvedFrameFixed,
  ): RateBound => rows === null || rows === "shorter"
    ? rows
    : shiftRates(rows[link]!, Float64Array.of(AutoMovieGeometryVector3.length(transform.position), 0, 0, 0, 0));
  // Several sites can use one link. The paths depend on the rig alone,
  // while a parting can change which of them still lie below the observer.
  const targets = new Map<number, Set<number>>();
  for (const frame of asked) {
    if (frame.type !== "fixed" || frame.body < 0) continue;
    const links = targets.get(frame.body);
    if (links) links.add(frame.link);
    else targets.set(frame.body, new Set([frame.link]));
  }
  const worldLinks = new Map<number, readonly number[]>();
  const linksOf = (body: number): readonly number[] => {
    let links = worldLinks.get(body);
    if (!links) {
      const { rig } = staging.bodies[body]!;
      const visited = new Set<number>();
      for (const target of targets.get(body)!)
        for (let at = target; at >= 0 && !visited.has(at); at = rig.links[at]!.parent)
          visited.add(at);
      links = [...visited].sort((a, b) => a - b);
      worldLinks.set(body, links);
    }
    return links;
  };

  const inWorld = (index: number, part: IAutoMovieMotionInterval): RateBound => {
    const still: IAutoMovieRigidTransform | null | undefined = stands[index];
    if (still) return standRates(AutoMovieGeometryVector3.length(still.position));
    const frame: IAutoMovieResolvedFrame = asked[index]!;
    if (frame.type !== "fixed") return ruled[index]?.rates(part.start, part.end) ?? null;
    const { body } = frame;
    return rowOf(
      passOf(`${body}`, part, () => {
        const chain: readonly IBoundChain[] | null = listBoundChain(staging, placement, { body, link: 0 }, part);
        const last: IBoundChain | undefined = chain?.at(-1);
        return chain && last
          ? [...chain.slice(0, -1), {
              ...last,
              links: linksOf(body),
            }]
          : null;
      }),
      frame,
    );
  };

  const attached = new Map<IAutoMovieResolvedPieces, ReadonlySet<number>>();
  /** Bounds of a frame below the link that sees it, or `undefined` where the way between them is not in one body. */
  const below = (
    index: number,
    part: IAutoMovieMotionInterval,
  ): RateBound | undefined => {
    const frame: IAutoMovieResolvedFrame = asked[index]!;
    if (within?.type !== "fixed" || frame.type !== "fixed" || within.body < 0 || frame.body !== within.body)
      return undefined;
    const { body, link } = within;
    const { rig } = staging.bodies[body]!;
    const own: IAutoMovieResolvedPieces | undefined = placement(body, part.start);
    if (own === undefined || own.interval.end < part.end) return null;
    // An entry has the same detached links throughout. Visit parents before
    // children and stop at every detached branch below the observer.
    let relative = attached.get(own);
    if (!relative) {
      const off = new Set(own.parted?.map((one) => one.link));
      const belowLink = new Set([link]);
      for (const target of linksOf(body))
        if (!off.has(target) && belowLink.has(rig.links[target]!.parent)) belowLink.add(target);
      attached.set(own, belowLink);
      relative = belowLink;
    }
    if (!relative.has(frame.link)) return undefined;
    const branch = relative;
    return rowOf(
      passOf(`below ${body}`, part, () => {
        const place = standCurve("place", [0, 0, 0], part);
        const attitude = standCurve("attitude", [0, 0, 0, 1], part);
        return [{
          rig,
          links: [...branch],
          // The seeing link stands in its own axes, as one that came off stands in the world.
          curves: { ...own, holder: -1, place, attitude, carrier: -1, link: -1, parted: [{ link, place, attitude }] },
        }];
      }),
      frame,
    );
  };

  return {
    framePieces: cut === pieces ? indexOf.at : findPieces.reader(pieces),
    knots: ruled.flatMap((one) => one?.knots ?? []),
    rates: (index, start, end) => inWorld(index, { start, end }),
    bound: (index, kind, start, end, apart) => {
      const part: IAutoMovieMotionInterval = { start, end };
      const frame: IAutoMovieResolvedFrame = asked[index]!;
      if (frame.type === "loose") return within === null && loose ? loose.bound(frame, kind, start, end) : null;
      let rates: RateBound | undefined = within === null ? inWorld(index, part) : below(index, part);
      if (rates === undefined) {
        const around: RateBound = inWorld(frames.length, part);
        const there: RateBound = inWorld(index, part);
        if (around === null || there === null || (kind === "place" && apart === undefined)) return null;
        rates = around === "shorter" || there === "shorter"
          ? "shorter"
          : seenRates(around, there, apart ?? 0, end - start);
      }
      if (rates === null) return null;
      if (rates === "shorter") return SHORTER;
      return kind === "place" ? rates.place : rates.turn;
    },
  };
}

