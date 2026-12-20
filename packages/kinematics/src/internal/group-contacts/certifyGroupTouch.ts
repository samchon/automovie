import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerVerdict,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import { AutoMoviePhysicsClearance as Clearance } from "@automovie/physics";

import type { IGroupMember } from "./IGroupMember";
import type { IGroupTouch } from "./IGroupTouch";
import { groupFinding } from "./groupFinding";
import { groupGapLimit } from "./groupGapLimit";
import { readGroupSite } from "./readGroupSite";

export function certifyGroupTouch(
  touch: IGroupTouch,
  members: ReadonlyMap<number, IGroupMember>,
  times: readonly number[],
): IAutoMovieCompilerFinding | null {
  const { a, b, group, contact } = touch;
  const first: IGroupMember = members.get(a.index)!;
  const second: IGroupMember = members.get(b.index)!;
  const observations: Map<number, Reader.IGroupContact> = new Map();
  function at(time: number): Reader.IGroupContact {
    const known: Reader.IGroupContact | undefined = observations.get(time);
    if (known) return known;
    const left: Reader.IMaterialPoint = readGroupSite(a, first.sample(time).subject);
    const right: Reader.IMaterialPoint = readGroupSite(b, second.sample(time).subject);
    const result: Reader.IGroupContact = { group, contact, a: left, b: right, gap: V.distance(left.point, right.point) };
    observations.set(time, result);
    return result;
  }
  function facing(time: number): number {
    const row: Reader.IGroupContact = at(time);
    return -V.dot(row.a.normal, row.b.normal);
  }
  for (let i: number = 1; i < times.length; ++i) {
    const start: number = times[i - 1]!;
    const end: number = times[i]!;
    if (start < touch.start || end > touch.end) continue;
    // hpp-core bc815168 src/continuous-validation/body-pair-collision.cc:70-128.
    // A unit normal moves at most its carrier's angular speed. The product
    // rule therefore bounds the rate of the dot by the sum of the two rates.
    const gap: IAutoMovieCompilerVerdict = Clearance.certify(start, end, a.speed, b.speed,
      -groupGapLimit, 0, (time) => -at(time).gap);
    const result: IAutoMovieCompilerVerdict = gap.type === "proof"
      ? Clearance.certify(start, end, a.spin, b.spin, 0, 0, facing) : gap;
    if (result.type === "proof") continue;
    const path: readonly (string | number)[] = ["contacts", contact];
    if (result.type === "undecided") return groupFinding(group, "uncertain", { start, end },
      "a bounded contact path", result.reason, path);
    const time: number = result.witness.filmTime!;
    const row: Reader.IGroupContact = at(time);
    if (gap.type !== "proof" && row.gap === groupGapLimit) {
      if (a.speed !== 0 || b.speed !== 0) return groupFinding(group, "uncertain", { time, ...row },
        "a certified gap over the interval", "The moving sites reach the film tolerance.", path, time);
      if (facing(time) > 0 && !a.spin && !b.spin) continue;
    }
    return groupFinding(group, "contact", { time, ...row }, "opposed material sites within the film tolerance",
      row.gap > groupGapLimit ? "The material points separate." : "The contact normals do not face each other.",
      path, time);
  }
  return null;
}
