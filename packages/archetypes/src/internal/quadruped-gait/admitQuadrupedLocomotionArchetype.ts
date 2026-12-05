import type { IAutoMovieGaitTable } from "@automovie/interface";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import { elevationQuadrupedGaitAdmission } from "./elevationQuadrupedGaitAdmission";
import { collectedQuadrupedGaitAdmission } from "./collectedQuadrupedGaitAdmission";

import { refuseQuadrupedLocomotion } from "./refuseQuadrupedLocomotion";
import { positiveQuadrupedLocomotion } from "./positiveQuadrupedLocomotion";

/** Validates and copies the clock and pose inputs for a complete gait table. */
export function admitQuadrupedLocomotionArchetype(
  table: AutoMovieArchetypeQuadrupedGait.ITable,
): AutoMovieArchetypeQuadrupedGait.ITable {
  if (table.order.length === 0)
    refuseQuadrupedLocomotion("table.order", table.order, "list at least one supported gait");
  positiveQuadrupedLocomotion(table.reference, "table.reference");
  nonnegative(table.hysteresis, "table.hysteresis");
  unit(table.follow.fore, "table.follow.fore");
  unit(table.follow.hind, "table.follow.hind");
  if (table.scaling !== undefined && table.scaling !== "absolute")
    refuseQuadrupedLocomotion("table.scaling", table.scaling, "use absolute or omit scaling");
  // The ride plants exactly the four limbs, left fore first as the stride's reference foot.
  if (
    table.limbs.length !== AutoMovieArchetypeQuadrupedGait.LIMBS.length ||
    AutoMovieArchetypeQuadrupedGait.LIMBS.some(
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
    if (
      !Object.keys(AutoMovieArchetypeQuadrupedGait.BEATS).includes(kind) ||
      gaits[kind] !== undefined
    )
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
    const rows: IAutoMovieGaitTable.IRow[] = admittedRows(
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
      unit(phases[limb], `${axis}.phases.${limb}`);
      if (phases[limb] === 1)
        refuseQuadrupedLocomotion(`${axis}.phases.${limb}`, 1, "use a phase below one");
    }
    if (phases.leftFore !== 0)
      refuseQuadrupedLocomotion(
        `${axis}.phases.leftFore`,
        phases.leftFore,
        "start the stride at leftFore touchdown",
      );
    nonnegative(source.bob, `${axis}.bob`);
    nonnegative(source.nod.range, `${axis}.nod.range`);
    if (!["support", "bob", "lead"].includes(source.nod.timing))
      refuseQuadrupedLocomotion(
        `${axis}.nod.timing`,
        source.nod.timing,
        "use support, bob or lead",
      );
    for (const end of ["fore", "hind"] as const) {
      nonnegative(source.fold[end], `${axis}.fold.${end}`);
      nonnegative(source.lift[end], `${axis}.lift.${end}`);
    }
    if (!automatic && source.change !== undefined)
      refuseQuadrupedLocomotion(
        `${axis}.change`,
        source.change,
        "omit automatic transitions for explicit-only gaits",
      );
    const change: IAutoMovieGaitTable.IChange | undefined = automatic
      ? transition(source.change, previous, rows, axis)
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
    limbs: AutoMovieArchetypeQuadrupedGait.LIMBS,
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

/**
   * Admit every positive SI clock and copy rows without a caller-owned
   * reference.
   */
function admittedRows(
  rows: readonly IAutoMovieGaitTable.IRow[],
  axis: string,
): IAutoMovieGaitTable.IRow[] {
  if (rows.length === 0)
    refuseQuadrupedLocomotion(axis, rows, "supply a nonempty speed-ordered row table");
  let previous: number = 0;
  return Array.from(
    rows,
    (
      row: IAutoMovieGaitTable.IRow,
      index: number,
    ): IAutoMovieGaitTable.IRow => {
      const at: string = `${axis}[${index}]`;
      positiveQuadrupedLocomotion(row.speed, `${at}.speed`);
      positiveQuadrupedLocomotion(row.stride, `${at}.stride`);
      positiveQuadrupedLocomotion(row.stance, `${at}.stance`);
      nonnegative(row.deviation, `${at}.deviation`);
      if (row.speed <= previous)
        refuseQuadrupedLocomotion(`${at}.speed`, row.speed, "increase row speeds strictly");
      if (row.stance >= row.stride || row.deviation >= row.stride)
        refuseQuadrupedLocomotion(
          at,
          row,
          "keep stance and stride spread below the positive period",
        );
      if (row.hindStance !== undefined) {
        positiveQuadrupedLocomotion(row.hindStance, `${at}.hindStance`);
        if (row.hindStance >= row.stride)
          refuseQuadrupedLocomotion(
            `${at}.hindStance`,
            row.hindStance,
            "leave a positive hind swing below the stride period",
          );
      }
      for (const pair of ["fore", "hind"] as const) {
        const stance: number | undefined = row.stances?.[pair];
        if (stance !== undefined && (stance <= 0 || stance >= row.stride))
          refuseQuadrupedLocomotion(
            `${at}.stances.${pair}`,
            stance,
            `give a contact duration above 0 and below ${row.stride} seconds`,
          );
      }
      previous = row.speed;
      return {
        speed: row.speed,
        stride: row.stride,
        deviation: row.deviation,
        stance: row.stance,
        ...(row.hindStance === undefined
          ? {}
          : { hindStance: row.hindStance }),
        ...(row.stances === undefined ? {} : { stances: { ...row.stances } }),
      };
    },
  );
}

/**
   * Admit ordered gait ranges and copy the existing owner's closed change-rule
   * vocabulary.
   */
function transition(
  rule: IAutoMovieGaitTable.IChange | undefined,
  previous: AutoMovieArchetypeQuadrupedGait.IGait | undefined,
  rows: readonly IAutoMovieGaitTable.IRow[],
  axis: string,
): IAutoMovieGaitTable.IChange | undefined {
  if (previous === undefined) {
    if (rule !== undefined)
      refuseQuadrupedLocomotion(
        `${axis}.change`,
        rule,
        "omit a change rule on the slowest gait",
      );
    return undefined;
  }

  // Measured gait ranges may nest; order concerns their starting speeds,
  // while the declared transition rule owns their common speed domain.
  if (rows[0]!.speed <= previous.rows[0]!.speed)
    refuseQuadrupedLocomotion(
      `${axis}.rows`,
      rows,
      "increase the minimum gait speed in gait order",
    );
  if (rule === undefined)
    refuseQuadrupedLocomotion(`${axis}.change`, rule, "declare the faster gait's change rule");
  if (rule.type === "speed") {
    positiveQuadrupedLocomotion(rule.speed, `${axis}.change.speed`);
    return { type: "speed", speed: rule.speed };
  }
  if (rule.type === "froude") {
    positiveQuadrupedLocomotion(rule.froude, `${axis}.change.froude`);
    return { type: "froude", froude: rule.froude };
  }
  if (rule.type === "mass") {
    positiveQuadrupedLocomotion(rule.speed, `${axis}.change.speed`);
    positiveQuadrupedLocomotion(rule.mass, `${axis}.change.mass`);
    return {
      type: "mass",
      speed: rule.speed,
      mass: rule.mass,
      exponent: rule.exponent,
    };
  }
  if (rows[0]!.speed > previous.rows[previous.rows.length - 1]!.speed)
    refuseQuadrupedLocomotion(
      `${axis}.change`,
      rule,
      "supply intersecting speed ranges for an overlap transition",
    );
  return { type: "overlap" };
}

/**
   * A nonnegative range, spread or hysteresis.
   */
function nonnegative(value: number, axis: string): void {
  if (value < 0) refuseQuadrupedLocomotion(axis, value, "supply a nonnegative value");
}

/**
   * A unit fraction; touchdown phases separately exclude the endpoint one.
   */
function unit(value: number, axis: string): void {
  if (value < 0 || value > 1)
    refuseQuadrupedLocomotion(axis, value, "supply a fraction from zero through one");
}
