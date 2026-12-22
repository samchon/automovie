import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { Rigs } from "../performance/retainedRigs";
import { gripFrame } from "./gripFrame";
import { gripFreedom } from "./gripFreedom";
import { gripMount } from "./gripMount";
import type { IArmTrack } from "./IArmTrack";
import type { IHold } from "./IHold";

/**
 * List the arm goals and contacts of a hold.
 *
 * The first hand carries the prop along its path. Any other one keeps its place
 * on the prop that this hand carries.
 */
export function publishHold(
  hold: IHold,
  actions: readonly IHumanAction[],
  rigs: Rigs,
  arms: IArmTrack[],
  contacts: Reader.IContact[],
): void {
  const { performer, prop, paths } = hold;
  const lead = hold.grips[0]!;
  for (const grip of hold.grips) {
    for (const { row } of actions) {
      if (row.performer !== performer || row.overlay !== null) continue;
      const start: number = Math.max(grip.start, row.interval.start);
      const end: number = Math.min(grip.end, row.interval.end);
      if (start >= end) continue;
      const contact: Reader.IContact = {
        performer, action: row.action, start, end, counterpart: prop,
        part: grip.side === "left" ? "leftHand" : "rightHand", kind: "grip",
        support: { kind: "prop", subject: prop, point: grip.site },
      };
      let cursor: number = start;
      for (const load of hold.loads ?? []) {
        const from: number = Math.max(start, load.start);
        const to: number = Math.min(end, load.end);
        if (from >= to) continue;
        if (from > cursor) contacts.push({ ...contact, start: cursor, end: from });
        contacts.push({ ...contact, start: from, end: to, load: load.share });
        cursor = to;
      }
      if (cursor < end) contacts.push(cursor === start ? contact : { ...contact, start: cursor });
    }
    const offset: Frame = Rigid.prepareRelative(lead.local)(grip.local);
    for (const [i, path] of paths.entries()) {
      if (grip.supporting && path.start <= grip.start) continue;
      const start: number = Math.max(grip.start, path.start);
      const end: number = Math.min(grip.end, paths[i + 1]?.start ?? grip.end);
      if (start >= end) continue;
      const common = { performer, side: grip.side, action: path.action, start, end,
        transport: { prop, stop: path.stop } };
      arms.push(grip === lead ? {
        ...common, kept: path.kept, bend: path.bend,
        terms: ({ filmSecond }) => ({ free: gripFreedom(performer, prop, grip, 1), span: null,
          on: path.on && filmSecond <= path.stop ? path.on : null }),
        at: (instant, owner) => Rigid.prepareCompose(path.at(instant.filmSecond, owner))(grip.local),
      } : {
        ...common, follows: lead.side,
        terms: () => ({ free: gripFreedom(performer, prop, grip, 1), span: null, on: gripMount(performer, prop, lead) }),
        at(_, posed) {
          const carrying = gripFrame(rigs, posed, lead.side);
          return carrying && Rigid.prepareCompose(carrying)(offset);
        },
      });
    }
  }
}
