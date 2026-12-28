import { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import type { IQuadrupedProportionsRay } from "../quadruped-anatomy/IQuadrupedProportionsRay";
import type { QuadrupedProportion } from "../quadruped-anatomy/QuadrupedProportion";
import type { IQuadrupedFigure } from "./IQuadrupedFigure";
import type { IQuadrupedPartInput } from "./IQuadrupedPartInput";
import { barTowards } from "./barTowards";

type Measure = IStandingBodies.Measure;

/** The saddle's middle behind the shoulder joints over the height at the withers, estimated. */
const SADDLE: number = 0.45 / 1.72;

/**
 * Lay a species' proportions out at one animal's height and girth.
 *
 * Every size is a closed form of the two, so that a draw may still vary them.
 */
export function measureQuadrupedFigure({
  body,
  withersHeight: withers,
  girth,
  radii = {},
  saddleBehind,
}: Pick<
  IQuadrupedPartInput,
  "body" | "withersHeight" | "girth" | "radii" | "saddleBehind"
>): IQuadrupedFigure {
  const tall = (share: number): Measure => M.times(share, withers);

  // The oval is a stadium of the measured proportion, and its outline is the girth.
  const { across, along } = body.section;
  const shape = across === along ? "round" : across < along ? "deep" : "wide";
  const flat: number = across < along ? across / along : along / across;
  const major: Measure = M.times(1 / (2 * Math.PI * flat + 4 * (1 - flat)), girth);
  const minor: Measure = M.times(flat, major);
  const [halfWidth, halfDepth] = shape === "wide" ? [major, minor] : [minor, major];

  /** The quantities that a species names instead of a number. */
  const named: Readonly<Record<string, Measure>> = {
    ...radii,
    withersHeight: withers,
    girth,
    barrelWidthRadius: halfWidth,
    barrelDepthRadius: halfDepth,
  };
  const bound = (value: Measure): Measure => {
    if (typeof value === "number") return value;
    if ("dimension" in value) return named[value.dimension] ?? value;
    if ("operator" in value)
      return { ...value, left: bound(value.left), right: bound(value.right) };
    return { ...value, of: bound(value.of) };
  };
  const size = (value: QuadrupedProportion): Measure =>
    typeof value === "number" ? tall(value) : bound(value);

  /** A bar stated by its length and pitch, or by where its far end lies. */
  const bar = (
    radius: QuadrupedProportion,
    line: Readonly<IQuadrupedProportionsRay> | Readonly<{ rise: number; ahead: number }>,
  ): IQuadrupedFigure.IBar => {
    if ("length" in line)
      return { lean: 90 - line.pitch, length: size(line.length), radius: size(radius) };
    const { lean, length } = barTowards(line.rise, line.ahead);
    return { lean, length: M.times(length, withers), radius: size(radius) };
  };

  const trunk: Measure = body.lengths.breast === true
    ? M.less(tall(body.lengths.trunk), halfDepth)
    : tall(body.lengths.trunk);
  const axis: Measure = M.less(tall(body.back), halfDepth);
  const rump: Measure = M.less(tall(body.buttock), trunk);

  const radiiOf: readonly QuadrupedProportion[] = [
    body.bones.upperLimb,
    body.bones.lowerLimb,
    body.bones.cannon,
    body.bones.pastern,
  ];
  const limb = (end: "fore" | "hind"): IQuadrupedFigure.ILimb => {
    const chain = body.chains?.[end];
    const digit: Measure = size(radiiOf[3]!);
    const stands = (
      lines: readonly Pick<IQuadrupedFigure.IBar, "lean" | "length">[],
      height: Measure,
      ahead: number,
    ): IQuadrupedFigure.ILimb => ({
      height,
      bars: lines.map((line, k) => ({
        ...line,
        radius: size(radiiOf[k]!),
      })) as unknown as IQuadrupedFigure.ILimb["bars"],
      rim: ahead > 0 ? 1 : ahead < 0 ? -1 : 0,
    });
    if (chain !== undefined) {
      // One factor stretches a source rig's bars from the joint to the floor.
      const lines = chain.offsets.map(({ ahead, down }) => barTowards(-down, ahead));
      const down: number = chain.offsets.reduce((all, { down: each }) => all + each, 0);
      const { ahead } = chain.offsets[3];
      const reach: Measure = M.less(
        tall(chain.joint),
        M.times(M.over(Math.abs(ahead), lines[3]!.length), digit),
      );
      return stands(
        lines.map(({ lean, length }) => ({ lean, length: M.times(M.over(length, down), reach) })),
        tall(chain.joint),
        ahead,
      );
    }
    const lengths: readonly number[] = body.lengths[end] ?? [0, 0, 0, 0];
    const stance: readonly number[] = body.stance[end] ?? [0, 0, 0, 0];
    return stands(
      lengths.map((length, k) => ({ lean: 180 - stance[k]!, length: tall(length) })),
      M.plus(
        M.times(
          M.plus(...lengths.map((length, k) => M.times(length, M.cosine(stance[k]!)))),
          withers,
        ),
        M.times(M.sine(Math.abs(stance[3]!)), digit),
      ),
      stance[3]!,
    );
  };
  const [fore, hind] = [limb("fore"), limb("hind")];

  const { poll, nose } = body.head;
  const { dock } = body.tail;
  const blade = body.scapula ?? AutoMovieArchetypeQuadrupedBody.SCAPULA;
  const tail: IQuadrupedFigure.IBar = bar(
    body.tail.radius,
    "length" in body.tail
      ? body.tail
      : { rise: -body.tail.drop, ahead: -body.tail.back },
  );
  return {
    withers,
    back: tall(body.back),
    barrel: { across: halfWidth, along: halfDepth, shape, axis, trunk, rump },
    saddle: M.less(M.times(0.5, trunk), saddleBehind ?? tall(SADDLE)),
    track: "flank" in body.track
      ? M.times(body.track.flank, halfWidth)
      : tall(body.track.shoulders),
    hump: tall(body.withers),
    neckRoot: tall(body.back - body.neck.root),
    neck: bar(
      body.neck.radius,
      "length" in poll ? poll : { rise: poll.rise + body.neck.root, ahead: poll.ahead },
    ),
    head: bar(
      body.head.radius,
      "length" in nose ? nose : { rise: -nose.drop, ahead: nose.ahead },
    ),
    tail: {
      ...tail,
      length: M.times(1 / AutoMovieArchetypeQuadrupedBody.TAIL.length, tail.length),
    },
    dock: typeof dock === "number"
      // Equally far up and back from the centre of the rump's rounded end.
      ? {
          behind: M.plus(rump, M.times(dock - 1, halfDepth)),
          above: M.times(dock, halfDepth),
        }
      : {
          behind: tall(dock.behind),
          above: M.less(M.plus(hind.height, tall(dock.rise)), axis),
        },
    scapula: {
      lean: 180 - blade.slope,
      length: tall(blade.length * (1 - blade.centre)),
      radius: size(body.bones.upperLimb),
    },
    fore,
    hind,
  };
}
