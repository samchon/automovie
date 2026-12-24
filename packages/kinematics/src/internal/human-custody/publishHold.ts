import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IArmTrack } from "./IArmTrack";
import type { IHold } from "./IHold";

export function publishHold(
  hold: IHold,
  actions: readonly IHumanAction[],
  arms: IArmTrack[],
  contacts: Reader.IContact[],
): void {
  const { performer, prop, paths } = hold;
  for (const grip of hold.grips) {
    for (const { row } of actions) {
      if (row.performer !== performer || row.overlay !== null) continue;
      const start: number = Math.max(grip.start, row.interval.start);
      const end: number = Math.min(grip.end, row.interval.end);
      if (start >= end) continue;
      const contact: Reader.IContact = {
        performer,
        action: row.action,
        start,
        end,
        counterpart: prop,
        part: grip.side === "left" ? "leftHand" : "rightHand",
        kind: "grip",
        support: { kind: "prop", subject: prop, point: grip.site },
      };
      let cursor: number = start;
      for (const load of hold.loads ?? []) {
        const from: number = Math.max(start, load.start);
        const to: number = Math.min(end, load.end);
        if (from >= to) continue;
        if (from > cursor)
          contacts.push({ ...contact, start: cursor, end: from });
        contacts.push({ ...contact, start: from, end: to, load: load.share });
        cursor = to;
      }
      if (cursor < end)
        contacts.push(cursor === start ? contact : { ...contact, start: cursor });
    }
    for (const [i, path] of paths.entries()) {
      if (grip.supporting && path.start <= grip.start) continue;
      const start: number = Math.max(grip.start, path.start);
      const end: number = Math.min(grip.end, paths[i + 1]?.start ?? grip.end);
      if (start < end) arms.push({
        performer, side: grip.side, action: path.action, start, end,
        bend: path.bend, collar: path.collar, transport: { prop, stop: path.stop },
        carry: hold.grips.length === 1 ? path.carry : undefined,
        at(instant, owner) {
          return Rigid.prepareCompose(path.at(instant.filmSecond, owner))(grip.local);
        },
      });
    }
  }
}
