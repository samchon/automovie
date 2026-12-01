import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalOwnershipEvent,
  IAutoMoviePhysicalPlayback,
  IAutoMovieStepPlanner,
} from "@automovie/interface";

import { contactReceiptFault } from "./contactReceiptFault";

/*
 * Refuse inconsistent causal metadata even when an archive has a valid
 * integrity trailer: budgets, references, clocks, orderings, unit normals and
 * allocation residuals. Contact episodes must fit the archive's film duration
 * and name known segments or the floor. Invalid metadata throws.
 */
export function admitPhysicalPlaybackMetadata(
  header: IAutoMoviePhysicalPlayback.IHeader,
): void {
  function segmentOf(body: string, bone: string): number {
    return header.segments.findIndex(
      (entry: (typeof header.segments)[number]): boolean =>
        entry[0] === body && entry[1] === bone,
    );
  }
  const bodies: string[] = header.segments
    .map(([body]: (typeof header.segments)[number]): string => body)
    .filter((body, index, list) => list.indexOf(body) === index);
  function time(value: number): boolean {
    return value >= 0 && value <= header.duration;
  }
  function identity(side: IAutoMovieContactReceipt["a"]): boolean {
    return (
      (side.body === "floor" && side.bone === "floor") ||
      segmentOf(side.body, side.bone) >= 0
    );
  }
  if (
    header.ownership.length >
    (3 * header.duration * header.rate + 1) * header.segments.length
  )
    throw new Error("Malformed physical playback ownership budget");
  const owners: (IAutoMoviePhysicalOwnershipEvent | undefined)[] =
    header.segments.map((): undefined => undefined);
  for (const entry of header.ownership) {
    const segment: number = segmentOf(entry.body, entry.bone);
    const previous: IAutoMoviePhysicalOwnershipEvent | undefined =
      owners[segment];
    if (
      segment < 0 ||
      !time(entry.seconds) ||
      (entry.stabilization !== undefined &&
        (entry.kind !== "return" || entry.stabilization < 0)) ||
      (!previous && (entry.seconds !== 0 || entry.kind === "return")) ||
      (previous &&
        (entry.seconds < previous.seconds ||
          entry.kind === previous.kind ||
          (entry.kind === "return" && previous.kind !== "dynamic") ||
          (entry.kind === "authored" && previous.kind !== "return")))
    )
      throw new Error("Malformed physical playback ownership transition");
    owners[segment] = entry;
  }
  if (
    header.segments.some(
      ([body, bone]: (typeof header.segments)[number]): boolean =>
        owners[segmentOf(body, bone)] === undefined,
    )
  )
    throw new Error("Missing physical playback initial ownership");
  if (
    header.supportWrenches.length >
    header.duration * header.rate * bodies.length
  )
    throw new Error("Malformed physical playback support-wrench budget");
  const wrenchTimes: number[] = bodies.map((): number => -1);
  for (const entry of header.supportWrenches) {
    const body: number = bodies.indexOf(entry.body);
    if (
      body < 0 ||
      !time(entry.seconds) ||
      entry.seconds <= wrenchTimes[body]! ||
      Math.abs(
        entry.seconds * header.rate - Math.round(entry.seconds * header.rate),
      ) > 1e-7 ||
      entry.pointCount < 0 ||
      entry.pointCount > 1024
    )
      throw new Error("Malformed physical playback support-wrench prediction");
    for (const kind of ["force", "torque"] as const)
      for (const axis of ["x", "y", "z"] as const)
        if (
          Math.abs(
            entry.requested[kind][axis] -
              entry.allocated[kind][axis] -
              entry.residual[kind][axis],
          ) >
          64 *
            Number.EPSILON *
            Math.max(
              1,
              Math.abs(entry.requested[kind][axis]),
              Math.abs(entry.allocated[kind][axis]),
            )
        )
          throw new Error("Inconsistent physical playback allocation residual");
    wrenchTimes[body] = entry.seconds;
  }
  for (const impulse of header.impulses)
    if (!bodies.includes(impulse.body) || !time(impulse.seconds))
      throw new Error("Malformed physical playback impulse");
  for (const [index, receipt] of header.contacts.entries()) {
    if (
      header.contacts
        .slice(0, index)
        .some((earlier): boolean => earlier.id === receipt.id) ||
      !identity(receipt.a) ||
      !identity(receipt.b) ||
      !time(receipt.seconds) ||
      !time(receipt.endSeconds)
    )
      throw new Error("Malformed physical playback contact episode");
    switch (contactReceiptFault(receipt)) {
      case "identity":
      case "episode":
      case "geometric-impulse":
      case "solver-impulse":
        throw new Error("Malformed physical playback contact episode");
      case "geometric-samples":
        throw new Error("Geometric contact cannot assert solved samples");
      case "sample":
        throw new Error("Malformed physical playback contact sample");
      case null:
        break;
    }

  }
  for (const [body, state] of Object.entries(header.recovery)) {
    function bone(name: string): boolean {
      return segmentOf(body, name) >= 0;
    }
    if (
      !bodies.includes(body) ||
      Object.keys(state.offsets).some((name: string): boolean => !bone(name)) ||
      [state.lostSince, state.outsideSince].some(
        (value: number | undefined): boolean =>
          value !== undefined && !time(value),
      ) ||
      (state.revision !== undefined && state.revision < 0) ||
      // A four-support body's swings are its gait's, one per bone, never
      // beside a two-support body's swing.
      (state.swings !== undefined &&
        (state.swing !== undefined ||
          Object.entries(state.swings).some(
            ([name, step]: [string, IAutoMovieStepPlanner.IStep]): boolean =>
              step.bone !== name,
          ))) ||
      (state.seating !== undefined &&
        Object.values(state.seating).some(
          (seat: NonNullable<typeof state.seating>[string]): boolean =>
            [seat.bearing, seat.flat, seat.entry].some(
              (share: number | undefined): boolean =>
                share !== undefined && (share < 0 || share > 1),
            ),
        ))
    )
      throw new Error("Malformed physical playback recovery state");
    for (let index: number = 1; index < state.steps.length; index++)
      if (state.steps[index]!.start < state.steps[index - 1]!.start)
        throw new Error("Nonchronological physical playback recovery steps");
    for (const step of [
      ...state.steps,
      ...(state.swing ? [state.swing] : []),
      ...Object.values(state.swings ?? {}),
    ]) {
      if (!bone(step.bone) || !time(step.start) || step.end <= step.start)
        throw new Error("Malformed physical playback recovery swing");
      // A final-frame recovery may still be airborne; its planned end can
      // legitimately lie beyond the completed film, unlike measured events.
      for (const placement of [step.from, step.to])
        if (placement.clearance < 0)
          throw new Error("Malformed physical playback support placement");
    }
    let previous: number = -1;
    for (const landing of state.landings ?? []) {
      if (
        !bone(landing.bone) ||
        !time(landing.seconds) ||
        landing.seconds < previous
      )
        throw new Error("Malformed physical playback measured landing");
      previous = landing.seconds;
    }
    for (const step of state.steps)
      if (
        step.resolved !== undefined &&
        (!time(step.resolved.seconds) ||
          step.resolved.seconds < step.start ||
          (step.resolved.status !== "cancelled" &&
            step.resolved.seconds < step.end))
      )
        throw new Error("Malformed physical playback recovery resolution");
    if (
      state.handoffs?.some(
        (handoff: NonNullable<typeof state.handoffs>[number]): boolean =>
          !bone(handoff.bone) || !time(handoff.seconds),
      )
    )
      throw new Error("Malformed physical playback recovery handoff");
    for (let index: number = 1; index < (state.handoffs?.length ?? 0); index++)
      if (state.handoffs![index]!.seconds < state.handoffs![index - 1]!.seconds)
        throw new Error("Nonchronological physical playback recovery handoffs");
  }
}
