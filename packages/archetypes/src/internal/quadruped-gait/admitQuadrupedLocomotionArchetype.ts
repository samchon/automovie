import type { IAutoMovieGaitTable } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import { QUADRUPED_GAIT_LIMBS } from "./QUADRUPED_GAIT_LIMBS";
import { admitQuadrupedGaitRows } from "./admitQuadrupedGaitRows";
import { collectedQuadrupedGaitAdmission } from "./collectedQuadrupedGaitAdmission";
import { elevationQuadrupedGaitAdmission } from "./elevationQuadrupedGaitAdmission";
import { nonnegativeQuadrupedLocomotion } from "./nonnegativeQuadrupedLocomotion";
import { positiveQuadrupedLocomotion } from "./positiveQuadrupedLocomotion";
import { refuseQuadrupedLocomotion } from "./refuseQuadrupedLocomotion";
import { transitionQuadrupedGait } from "./transitionQuadrupedGait";
import { unitQuadrupedLocomotion } from "./unitQuadrupedLocomotion";

/** Validates and copies the clock and pose inputs for a complete gait table. */
export function admitQuadrupedLocomotionArchetype(
  table: AutoMovieArchetypeQuadrupedGait.ITable,
): AutoMovieArchetypeQuadrupedGait.ITable {
  if (table.order.length === 0)
    refuseQuadrupedLocomotion("table.order", table.order, "list at least one supported gait");
  positiveQuadrupedLocomotion(table.reference, "table.reference");
  nonnegativeQuadrupedLocomotion(table.hysteresis, "table.hysteresis");
  unitQuadrupedLocomotion(table.follow.fore, "table.follow.fore");
  unitQuadrupedLocomotion(table.follow.hind, "table.follow.hind");
  // The ride plants exactly the four limbs, left fore first as the stride's reference foot.
  if (
    table.limbs.length !== QUADRUPED_GAIT_LIMBS.length ||
    QUADRUPED_GAIT_LIMBS.some(
      (
        limb: IAutoMovieGaitTable.ILimb<AutoMovieArchetypeQuadrupedBody.Limb>,
        index: number,
      ): boolean =>
        table.limbs[index]!.effector !== limb.effector ||
        table.limbs[index]!.pair !== limb.pair ||
        table.limbs[index]!.side !== limb.side,
    )
  )
    refuseQuadrupedLocomotion(
      "table.limbs",
      table.limbs,
      "declare the four limbs, left fore first, with their pairs and sides",
    );
  const order: AutoMovieArchetypeQuadrupedGait.Gait[] = [];
  const explicit: AutoMovieArchetypeQuadrupedGait.Gait[] = [];
  const declared: readonly AutoMovieArchetypeQuadrupedGait.Gait[] = [
    ...table.order,
    ...(table.explicit ?? []),
  ];
  const gaits: Partial<
    Record<
      AutoMovieArchetypeQuadrupedGait.Gait,
      AutoMovieArchetypeQuadrupedGait.IGait
    >
  > = {};
  let previous: AutoMovieArchetypeQuadrupedGait.IGait | undefined;
  for (let index: number = 0; index < declared.length; index++) {
    const kind: AutoMovieArchetypeQuadrupedGait.Gait = declared[index]!;
    const automatic: boolean = index < table.order.length;
    if (gaits[kind] !== undefined)
      refuseQuadrupedLocomotion(
        automatic ? "table.order" : "table.explicit",
        kind,
        "use distinct supported gait names across both lists",
      );
    const source: AutoMovieArchetypeQuadrupedGait.IGait | undefined =
      table.gaits[kind];
    const axis: string = `table.gaits.${kind}`;
    if (source === undefined)
      refuseQuadrupedLocomotion(axis, source, "supply every ordered gait");
    const rows: IAutoMovieGaitTable.IRow[] = admitQuadrupedGaitRows(
      source.rows,
      `${axis}.rows`,
    );
    const phases: Record<AutoMovieArchetypeQuadrupedBody.Limb, number> = {
      ...source.phases,
    };
    for (const limb of [
      "leftFore",
      "rightFore",
      "leftHind",
      "rightHind",
    ] as const) {
      unitQuadrupedLocomotion(phases[limb], `${axis}.phases.${limb}`);
      if (phases[limb] === 1)
        refuseQuadrupedLocomotion(`${axis}.phases.${limb}`, 1, "use a phase below one");
    }
    if (phases.leftFore !== 0)
      refuseQuadrupedLocomotion(
        `${axis}.phases.leftFore`,
        phases.leftFore,
        "start the stride at leftFore touchdown",
      );
    nonnegativeQuadrupedLocomotion(source.bob, `${axis}.bob`);
    nonnegativeQuadrupedLocomotion(source.nod.range, `${axis}.nod.range`);
    for (const end of ["fore", "hind"] as const) {
      nonnegativeQuadrupedLocomotion(source.fold[end], `${axis}.fold.${end}`);
      nonnegativeQuadrupedLocomotion(source.lift[end], `${axis}.lift.${end}`);
    }
    if (!automatic && source.change !== undefined)
      refuseQuadrupedLocomotion(
        `${axis}.change`,
        source.change,
        "omit automatic transitions for explicit-only gaits",
      );
    const change: IAutoMovieGaitTable.IChange | undefined = automatic
      ? transitionQuadrupedGait(source.change, previous, rows, axis)
      : undefined;
    const current: AutoMovieArchetypeQuadrupedGait.IGait = {
      rows,
      phases,
      bob: source.bob,
      nod: { range: source.nod.range, timing: source.nod.timing },
      fold: { ...source.fold },
      lift: { ...source.lift },
      ...elevationQuadrupedGaitAdmission(source.elevation, axis),
      ...(change === undefined ? {} : { change }),
    };
    if (automatic) {
      order.push(kind);
      previous = current;
    } else explicit.push(kind);
    gaits[kind] = current;
  }
  if (
    Object.keys(table.gaits).some(
      (key: string): boolean =>
        !declared.some(
          (gait: AutoMovieArchetypeQuadrupedGait.Gait): boolean =>
            gait === key,
        ),
    )
  )
    refuseQuadrupedLocomotion(
      "table.gaits",
      table.gaits,
      "list every supplied gait in order or explicit",
    );
  if (table.backward !== undefined && !explicit.includes(table.backward))
    refuseQuadrupedLocomotion(
      "table.backward",
      table.backward,
      "name an explicit-only gait as the backward gait",
    );
  return {
    limbs: QUADRUPED_GAIT_LIMBS,
    order,
    ...(explicit.length === 0 ? {} : { explicit }),
    ...(table.backward === undefined ? {} : { backward: table.backward }),
    ...collectedQuadrupedGaitAdmission(table.collected, order, explicit),
    gaits,
    reference: table.reference,
    hysteresis: table.hysteresis,
    follow: { ...table.follow },
    ...(table.scaling === undefined ? {} : { scaling: table.scaling }),
  };
}
