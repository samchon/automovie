import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalOwnershipEvent,
  IAutoMoviePhysicalPlayback,
  IAutoMovieStepPlanner,
} from "@automovie/interface";

import { contactReceiptFault } from "../physical-simulation/contactReceiptFault";

/*
 * Refuse inconsistent causal metadata even when an archive has a valid
 * integrity trailer: budgets, references, clocks, orderings, unit normals and
 * allocation residuals. Contact episodes must fit the archive's film duration
 * and name known segments or the floor. Invalid metadata throws.
 */
export function admitPhysicalPlaybackMetadata(
  header: IAutoMoviePhysicalPlayback.IHeader,
): void {
  if (
    !(Number.isFinite(header.end) && header.end > 0) ||
    !(Number.isSafeInteger(header.rate) && header.rate > 0) ||
    !Array.isArray(header.segments) ||
    !header.segments.length ||
    !Array.isArray(header.ownership) ||
    !Array.isArray(header.supportWrenches) ||
    !Array.isArray(header.impulses) ||
    !Array.isArray(header.contacts) ||
    header.recovery === null ||
    typeof header.recovery !== "object" ||
    Array.isArray(header.recovery)
  )
    throw new Error("Malformed physical playback metadata");
  const segments = new Map<string, Map<string, number>>();
  for (const [index, entry] of header.segments.entries()) {
    if (
      !Array.isArray(entry) ||
      entry.length !== 2 ||
      entry.some((name): boolean => typeof name !== "string" || !name.trim())
    )
      throw new Error("Malformed physical playback segment identity");
    const [body, bone] = entry;
    let bones = segments.get(body);
    if (bones === undefined) segments.set(body, (bones = new Map()));
    if (bones.has(bone))
      throw new Error("Duplicate physical playback segment identity");
    bones.set(bone, index);
  }
  function segmentOf(body: string, bone: string): number {
    return segments.get(body)?.get(bone) ?? -1;
  }
  function time(t: number): boolean {
    return Number.isFinite(t) && t >= 0 && t <= header.end;
  }
  function identity(side: IAutoMovieContactReceipt["a"]): boolean {
    return (
      (side.body === "floor" && side.bone === "floor") ||
      segmentOf(side.body, side.bone) >= 0
    );
  }
  if (
    header.ownership.length >
    (3 * header.end * header.rate + 1) * header.segments.length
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
      !time(entry.time) ||
      (entry.kind !== "authored" &&
        entry.kind !== "dynamic" &&
        entry.kind !== "return") ||
      (entry.stabilization !== undefined &&
        (entry.kind !== "return" ||
          !Number.isFinite(entry.stabilization) ||
          entry.stabilization < 0)) ||
      (!previous && (entry.time !== 0 || entry.kind === "return")) ||
      (previous &&
        (entry.time < previous.time ||
          entry.kind === previous.kind ||
          (entry.kind === "return" && previous.kind !== "dynamic") ||
          (entry.kind === "authored" && previous.kind !== "return")))
    )
      throw new Error("Malformed physical playback ownership transition");
    owners[segment] = entry;
  }
  if (owners.some((entry): boolean => entry === undefined))
    throw new Error("Missing physical playback initial ownership");
  if (header.supportWrenches.length > Math.round(header.end * header.rate) * segments.size)
    throw new Error("Malformed physical playback support-wrench budget");
  const wrenchTimes = new Map<string, number>();
  for (const entry of header.supportWrenches) {
    if (
      !segments.has(entry.body) ||
      !time(entry.time) ||
      entry.time <= (wrenchTimes.get(entry.body) ?? -1) ||
      Math.abs(
        entry.time * header.rate - Math.round(entry.time * header.rate),
      ) > 1e-7 ||
      !Number.isSafeInteger(entry.pointCount) ||
      entry.pointCount < 0 ||
      entry.pointCount > 1024
    )
      throw new Error("Malformed physical playback support-wrench prediction");
    for (const kind of ["force", "torque"] as const)
      for (const axis of ["x", "y", "z"] as const)
        if (
          !Number.isFinite(entry.requested[kind][axis]) ||
          !Number.isFinite(entry.allocated[kind][axis]) ||
          !Number.isFinite(entry.residual[kind][axis]) ||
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
    wrenchTimes.set(entry.body, entry.time);
  }
  for (const impulse of header.impulses)
    if (!segments.has(impulse.body) || !time(impulse.time))
      throw new Error("Malformed physical playback impulse");
  const contacts = new Set<string>();
  for (const receipt of header.contacts) {
    if (
      contacts.has(receipt.id) ||
      !identity(receipt.a) ||
      !identity(receipt.b) ||
      !time(receipt.start) ||
      !time(receipt.end)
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
    contacts.add(receipt.id);
  }
  for (const [body, state] of Object.entries(header.recovery)) {
    function bone(name: string): boolean {
      return segmentOf(body, name) >= 0;
    }
    if (
      !segments.has(body) ||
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
              (ratio: number | undefined): boolean =>
                ratio !== undefined && (ratio < 0 || ratio > 1),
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
      if (!bone(step.bone) || !time(step.start) || !(step.end > step.start))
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
        !time(landing.time) ||
        landing.time < previous
      )
        throw new Error("Malformed physical playback measured landing");
      previous = landing.time;
    }
    for (const step of state.steps)
      if (
        step.resolved !== undefined &&
        (!time(step.resolved.time) ||
          step.resolved.time < step.start ||
          (step.resolved.status !== "cancelled" &&
            step.resolved.time < step.end))
      )
        throw new Error("Malformed physical playback recovery resolution");
    if (
      state.handoffs?.some(
        (handoff: NonNullable<typeof state.handoffs>[number]): boolean =>
          !bone(handoff.bone) || !time(handoff.time),
      )
    )
      throw new Error("Malformed physical playback recovery handoff");
    for (let index: number = 1; index < (state.handoffs?.length ?? 0); index++)
      if (state.handoffs![index]!.time < state.handoffs![index - 1]!.time)
        throw new Error("Nonchronological physical playback recovery handoffs");
  }
  admitFiniteValues(header);
}

/*
 * Reject numeric overflow anywhere in the metadata, including nested
 * recovery plans and measures that do not otherwise have a range check.
 */
function admitFiniteValues(header: IAutoMoviePhysicalPlayback.IHeader): void {
  const visited = new Set<object>();
  const pending: object[] = [header];
  for (let entry = pending.pop(); entry !== undefined; entry = pending.pop()) {
    if (visited.has(entry)) continue;
    visited.add(entry);
    for (const value of Object.values(entry)) {
      if (typeof value === "number" && !Number.isFinite(value))
        throw new Error("Nonfinite physical playback metadata");
      if (value !== null && typeof value === "object") pending.push(value);
    }
  }
}
