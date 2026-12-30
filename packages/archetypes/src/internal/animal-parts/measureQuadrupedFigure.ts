import { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import type { IQuadrupedProportionsRay } from "../quadruped-anatomy/IQuadrupedProportionsRay";
import type { QuadrupedProportion } from "../quadruped-anatomy/QuadrupedProportion";
import { soleRim } from "../quadruped-anatomy/soleRim";
import type { IQuadrupedFigure } from "./IQuadrupedFigure";
import type { IQuadrupedPartInput } from "./IQuadrupedPartInput";
import { barTowards } from "./barTowards";

type Measure = IStandingBodies.Measure;

/** The saddle's middle behind the shoulder joints over the height at the withers, estimated. */
const SADDLE: Measure = M.over(0.45, 1.72);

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
  const directions: IQuadrupedFigure.IBars = { units: {}, laws: {}, bindings: {} };
  const tall = (share: Measure): Measure => M.times(share, withers);

  // The oval is a stadium of the measured proportion, and its outline is the girth.
  const { across, along } = body.section;
  const wide = { operator: ">", left: across, right: along } as const;
  const deep = { operator: ">", left: along, right: across } as const;
  const span: Measure = M.most(across, along);
  const flat: Measure = M.over(M.least(across, along), span);
  const perimeter: Measure = M.plus(M.times(M.times(2, Math.PI), flat), M.times(4, M.less(1, flat)));
  const major: Measure = { operator: "/", left: girth, right: perimeter };
  const halfWidth: Measure = M.times(M.over(across, span), major);
  const halfDepth: Measure = M.times(M.over(along, span), major);
  const radius: Measure = M.times(flat, major);

  /** The quantities that a species names instead of a number. */
  const named: Readonly<Record<string, Measure>> = {
    ...radii,
    withersHeight: withers,
    girth,
    barrelWidthRadius: halfWidth,
    barrelDepthRadius: halfDepth,
  };
  for (const [name, value] of Object.entries(named)) {
    directions.units[name] = "m";
    directions.bindings[name] = value;
  }
  const size = (value: QuadrupedProportion): Measure =>
    typeof value === "number" ? tall(value) : value;

  /** A bar stated by its length and pitch, or by where its far end lies. */
  const bar = (
    name: string,
    radius: QuadrupedProportion,
    line: Readonly<IQuadrupedProportionsRay> | Readonly<{ rise: Measure; ahead: Measure }>,
  ): IQuadrupedFigure.IBar => {
    if ("length" in line)
      return { lean: M.less(90, line.pitch), length: size(line.length), radius: size(radius) };
    const { lean, length } = barTowards(directions, name, line.rise, line.ahead);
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
      rim: soleRim(ahead),
    });
    if (chain !== undefined) {
      // One factor stretches a source rig's bars from the joint to the floor.
      const lines = chain.offsets.map(({ ahead, down }, index) =>
        barTowards(directions, `${end}Bar${index}`, M.times(-1, down), ahead));
      const down: Measure = M.plus(...chain.offsets.map((offset) => offset.down));
      const { ahead } = chain.offsets[3];
      const reach: Measure = M.less(
        tall(chain.joint),
        M.times(M.over(M.most(ahead, M.times(-1, ahead)), lines[3]!.length), digit),
      );
      return stands(
        lines.map(({ lean, length }) => ({ lean, length: M.times(M.over(length, down), reach) })),
        tall(chain.joint),
        ahead,
      );
    }
    const lengths: readonly Measure[] = body.lengths[end] ?? [0, 0, 0, 0];
    const stance: readonly number[] = body.stance[end] ?? [0, 0, 0, 0];
    return stands(
      lengths.map((length, k) => ({ lean: M.less(180, stance[k]!), length: tall(length) })),
      M.plus(
        M.times(
          M.plus(...lengths.map((length, k) => M.times(length, M.cosine(stance[k]!)))),
          withers,
        ),
        M.times(M.sine(M.most(stance[3]!, M.times(-1, stance[3]!))), digit),
      ),
      stance[3]!,
    );
  };
  const [fore, hind] = [limb("fore"), limb("hind")];

  const { poll, nose } = body.head;
  const { dock } = body.tail;
  const blade = body.scapula ?? AutoMovieArchetypeQuadrupedBody.SCAPULA;
  const tail: IQuadrupedFigure.IBar = bar(
    "tail",
    body.tail.radius,
    "length" in body.tail
      ? body.tail
      : { rise: M.times(-1, body.tail.drop), ahead: M.times(-1, body.tail.back) },
  );
  return {
    directions,
    fittings: [],
    withers,
    back: tall(body.back),
    barrel: {
      across: halfWidth, along: halfDepth, wide, deep, axis, trunk, rump, radius,
      level: M.times(wide, M.less(halfWidth, radius)),
      upright: M.times(deep, M.less(halfDepth, radius)),
    },
    saddle: M.less(M.times(0.5, trunk), saddleBehind ?? tall(SADDLE)),
    track: "flank" in body.track
      ? M.times(body.track.flank, halfWidth)
      : tall(body.track.shoulders),
    hump: tall(body.withers),
    neckRoot: tall(M.less(body.back, body.neck.root)),
    neck: bar(
      "neck",
      body.neck.radius,
      "length" in poll ? poll : { rise: M.plus(poll.rise, body.neck.root), ahead: poll.ahead },
    ),
    head: bar(
      "nose",
      body.head.radius,
      "length" in nose ? nose : { rise: M.times(-1, nose.drop), ahead: nose.ahead },
    ),
    tail: {
      ...tail,
      length: { operator: "/", left: tail.length, right: AutoMovieArchetypeQuadrupedBody.TAIL.length },
    },
    dock: typeof dock === "number"
      // Equally far up and back from the centre of the rump's rounded end.
      ? {
          behind: M.plus(rump, M.times(M.less(dock, 1), halfDepth)),
          above: M.times(dock, halfDepth),
        }
      : {
          behind: tall(dock.behind),
          above: M.less(M.plus(hind.height, tall(dock.rise)), axis),
        },
    scapula: {
      lean: M.less(180, blade.slope),
      length: tall(M.times(blade.length, M.less(1, blade.centre))),
      radius: size(body.bones.upperLimb),
    },
    fore,
    hind,
  };
}
