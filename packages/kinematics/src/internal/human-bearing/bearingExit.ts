import type {
  IAutoMovieBodyMeasure,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IPerformanceCall } from "../performance/IPerformanceCall";
import type { IRig } from "../performance/retainedRigs";
import type { IBorneSeat } from "./IBorneSeat";
import { keyPosture } from "./keyPosture";
import { seatBorne } from "./seatBorne";
import { settleBorne } from "./settleBorne";

type Measures = ReadonlyMap<keyof IAutoMovieBodyMeasure, number>;

/**
 * The standing place of a body after others have borne it and set it down.
 *
 * The bearers stand in the posture that they enter the performance with, as the
 * clock knows no other.
 *
 * @param place The root of a bearer when the body is down.
 * @returns The place, undefined for a part that is no borne role, for a cut
 *   before the body is down, or where the clock did not read a body.
 */
export function bearingExit(
  { row, parts }: IHumanAction,
  call: Pick<IPerformanceCall, "facts" | "performerBar">,
  place: (performer: string) => Frame | undefined,
): Frame | undefined {
  const part = parts.find(({ type }) => type === "bearPerson");
  if (part?.type !== "bearPerson" || part.props.role !== "borne") return undefined;
  const { partners, key, secondKey, end, back } = part.props;
  const down: number | undefined = row.instants.find(({ name }) => name === (back ?? end))?.filmSecond;
  if (down === undefined || down > row.interval.end) return undefined;
  function read(performer: string) {
    const bar = call.performerBar?.(performer);
    if (!bar?.bones) return undefined;
    const measures: Measures = new Map(call.facts?.measures.filter(({ actor }) => actor === performer)
      .map(({ name, value }) => [name, value]));
    const rig: IRig = { ...bar.rig, measures };
    return { rig, bones: bar.bones, joints: bar.joints };
  }
  const own = read(row.performer);
  if (!own?.rig.resolve || !own.rig.skeleton) return undefined;
  const seats: IBorneSeat[] = [];
  for (const [performer, seat] of [[partners.bearer, key], [partners.second, secondKey]] as const) {
    if (performer === undefined || seat === undefined) continue;
    const bearer = read(performer);
    const root: Frame | undefined = place(performer);
    if (!bearer || !root) return undefined;
    seats.push({ key: seat, bearer: { rig: bearer.rig, root, bones: bearer.bones } });
  }
  const first = seats[0];
  const posture = first && keyPosture(first.key, own.rig, first.bearer.rig);
  if (!posture) return undefined;
  const bones = own.rig.resolve({ skeleton: own.rig.skeleton.id, root: null,
    joints: [...own.joints.filter(({ bone }) => !posture.has(bone)), ...posture.values()] });
  const rides: IBorneSeat.IPlace | string = seatBorne(own.rig, bones, seats);
  if (typeof rides === "string") return undefined;
  return settleBorne({ rig: own.rig, root: rides.root, bones }, seats) ?? undefined;
}
