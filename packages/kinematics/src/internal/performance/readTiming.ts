import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieCompilerSelection,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanSelection } from "../human-selection/IHumanSelection";
import type { IStanceMeasure } from "../human-support/IStanceMeasure";
import { measureStance } from "../human-support/measureStance";
import type { ICallList } from "./ICallList";
import type { IClockFacts } from "./IClockFacts";
import type { IPerformanceCall } from "./IPerformanceCall";
import type { IPerformanceTiming } from "./IPerformanceTiming";
import { prepareBarRig } from "./prepareBarRig";
import { readCalls } from "./readCalls";
import type { registerPhaseClock } from "./registerPhaseClock";
import type { IRig } from "./retainedRigs";
import { schedulePerformance } from "./schedulePerformance";

function cloneFrame(frame: Frame): Frame {
  const p = frame.position, r = frame.rotation;
  return {
    position: { x: p.x, y: p.y, z: p.z },
    rotation: { x: r.x, y: r.y, z: r.z, w: r.w },
  };
}

export function readTiming(
  context: Context,
  selection: IAutoMovieCompilerSelection<"performance">,
  clock: ReturnType<typeof registerPhaseClock>,
  facts?: IClockFacts,
  list?: ICallList,
  diagnose = false,
): IAutoMovieResult<IPerformanceTiming, Registry.IRelative<string>, IPerformanceTiming | null> {
  if (!list) {
    const source = readCalls(context, selection);
    if (!source.success) return source;
    list = source.value;
  }
  const root = context.member("performance", selection.id, selection.scope)!;
  const members = root.child("performers")!;
  const bars = new Map(facts?.bars?.map((data) => [data.actor, data]));
  const entries = new Map<string, ReturnType<NonNullable<IPerformanceCall["bar"]>>>();
  const entryFrames = new Map<string, Frame | undefined>();
  const performerIndex = new Map<string, number>();
  function measuredRig(data: Parameters<typeof prepareBarRig>[0]): IRig {
    return { ...prepareBarRig(data), measures: new Map(facts!.measures.filter(({ actor }) => actor === data.actor)
      .map(({ name, value }) => [name, value])) };
  }
  for (let i = 0; i < list.performers.length; ++i) performerIndex.set(list.performers[i]!, i);
  function performerBar(actor: string): ReturnType<NonNullable<IPerformanceCall["bar"]>> {
    const data = bars.get(actor);
    if (!data) return undefined;
    if (entries.has(actor)) return entries.get(actor);
    const index = performerIndex.get(actor);
    if (index === undefined) return undefined;
    const pose = members.child(index)!.child("pose")?.value;
    if (pose && ("type" in pose || pose.root)) return undefined;
    const rig = measuredRig(data);
    const joints = pose?.joints ?? [];
    let bones: IAutoMovieResolvedBones | undefined;
    const resolve = rig.resolve;
    const entry = {
      rig, joints,
      get bones() {
        if (!bones && resolve) bones = resolve({ skeleton: data.skeleton.id, root: null, joints: [...joints] });
        return bones;
      },
    };
    entries.set(actor, entry);
    return entry;
  }
  const measured = new Map<string, IRig>();
  function performerStance(actor: string, frame: Frame): IStanceMeasure | undefined {
    const data = bars.get(actor);
    if (!data) return undefined;
    let rig: IRig | undefined = measured.get(actor);
    if (!rig) {
      rig = measuredRig(data);
      measured.set(actor, rig);
    }
    return measureStance({ rig, root: frame, bones: rig.resolve!({ skeleton: data.skeleton.id, root: null, joints: [] }) });
  }
  function performerEntry(actor: string): Frame | undefined {
    if (entryFrames.has(actor)) {
      const cached = entryFrames.get(actor);
      return cached ? cloneFrame(cached) : undefined;
    }
    const index = performerIndex.get(actor);
    if (index === undefined) return undefined;
    const source = members.child(index)!.child("source")!;
    const frame = source.child("type")?.value === "spawn" ? source.child("frame")?.value : undefined;
    entryFrames.set(actor, frame);
    return frame ? cloneFrame(frame) : undefined;
  }
  const calls = list.calls.map((call) => ({ ...call, facts,
    bar: () => performerBar(call.performer),
    performerBar,
    stance: performerStance,
    entry: () => performerEntry(call.performer),
    performerEntry,
    get transport() {
      return members.child(performerIndex.get(call.performer)!)!
        .child("profile")?.child("style")?.child("transport")?.value;
    },
  }));
  // The schedule only depends on the selected person's profile or seed.
  // Read the initial grips lazily, without projecting prop models or tracks.
  let props: IHumanSelection["props"] | undefined;
  return schedulePerformance(context, clock, list.performers, calls, list.cues, {
    performers: list.performers.map((id, index) => {
      let hasProfile = false;
      let profileValue: IHumanSelection["performers"][number]["profile"];
      let hasSeed = false;
      let seedValue: IHumanSelection["performers"][number]["seed"];
      return {
        id,
        get profile() {
          if (!hasProfile) {
            hasProfile = true;
            profileValue = members.child(index)!.child("profile")?.value;
          }
          return profileValue;
        },
        get seed() {
          if (!hasSeed) {
            hasSeed = true;
            seedValue = members.child(index)!.child("seed")?.value;
          }
          return seedValue;
        },
      };
    }),
    get props() {
      if (props) return props;
      const rows = root.child("props");
      const held: IHumanSelection["props"][number][] = [];
      for (let i = 0; rows; i++) {
        const row = rows.child(i);
        if (!row) break;
        held.push({ id: row.child("id")!.value, held: row.child("held")?.value });
      }
      props = held;
      return props;
    },
  }, diagnose, list.speech);
}
