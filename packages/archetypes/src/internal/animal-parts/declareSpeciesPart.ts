import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import type { IDeclareQuadrupedAnimalProps } from "../quadruped-anatomy/IDeclareQuadrupedAnimalProps";
import type { QuadrupedJoints } from "../quadruped-anatomy/QuadrupedJoints";
import { bendQuadrupedJoints } from "../quadruped-anatomy/bendQuadrupedJoints";
import { changeQuadrupedBody } from "../quadruped-anatomy/changeQuadrupedBody";
import type { IQuadrupedPartInput } from "./IQuadrupedPartInput";
import { declareQuadrupedPart } from "./declareQuadrupedPart";
import { declareTackFittings } from "./declareTackFittings";

type Measure = IStandingBodies.Measure;

/**
 * An animal of one measured group at its author's sizes.
 *
 * What was measured on the group follows the animal's height, unless the author states it.
 */
export function declareSpeciesPart(props: {
  /** What was measured of the group. */
  readonly row: IDeclareQuadrupedAnimalProps.ICohort;

  /** What the joints of its kind allow. */
  readonly joints: QuadrupedJoints;

  /** What the author states. */
  readonly params: AutoMovieArchetypeQuadrupedBody.IAnimalPartParams &
    Pick<IQuadrupedPartInput, "earLength" | "aims" | "udder">;

  /** Kilograms where the author states none. */
  readonly massKg: IStandingBodies.Measure;
  readonly material: string;
  readonly footMaterial: string;

  /** What only this kind has, at its height over the group's own. */
  readonly own?: (animal: {
    readonly body: Readonly<AutoMovieArchetypeQuadrupedBody.IBody>;
    readonly withers: Measure;
    readonly scale: Measure;
  }) => Partial<Pick<IQuadrupedPartInput, "ears" | "fittings">>;
}): IAutoMoviePartAssembly {
  const { row, params } = props;
  const { build } = params;
  const body = changeQuadrupedBody(row.body, build?.body);
  const withers: Measure = params.withersHeight ?? build?.withers ?? row.withers;
  const scale: Measure = MEASURE.over(withers, row.withers);
  const own = props.own?.({ body, withers, scale });
  return declareQuadrupedPart({
    body,
    joints: bendQuadrupedJoints(props.joints, build?.angles),
    ranges: build?.ranges,
    withersHeight: withers,
    girth: params.girth ?? build?.girth ?? MEASURE.times(row.girth, scale),
    massKg: params.massKg ?? props.massKg,
    radii: Object.fromEntries(
      Object.entries(row.girths ?? {}).map(([bar, girth]): [string, Measure] => [
        `${bar}Radius`,
        MEASURE.times(MEASURE.over(girth, MEASURE.times(2, Math.PI)), scale),
      ]),
    ),
    saddleBehind: params.saddleBehind,
    earLength: params.earLength,
    aims: params.aims,
    udder: params.udder,
    attachments: {
      ...(params.saddleAttachment !== undefined ? { saddleMount: params.saddleAttachment } : {}),
      ...(params.neckAttachment !== undefined ? { hitchMount: params.neckAttachment } : {}),
      ...(params.headAttachment !== undefined ? { headgearMount: params.headAttachment } : {}),
    },
    material: props.material,
    footMaterial: props.footMaterial,
    colors: { ...row.body.colors, ...params.colors },
    drawing: params.drawing,
    ...(own?.ears !== undefined ? { ears: own.ears } : {}),
    fittings: (figure) => [
      ...(own?.fittings?.(figure) ?? []),
      ...declareTackFittings(figure, body, params.tack ?? {}),
    ],
  });
}
