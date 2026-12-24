import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase as Base,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareStanceTrack } from "../human-stance/prepareStanceTrack";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import type { IRig } from "../performance/retainedRigs";
import type { IFloorBearing } from "./IFloorBearing";
import type { IFloorStage } from "./IFloorStage";
import type { IFloorState } from "./IFloorState";
import { levelAttitude } from "./levelAttitude";

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * Take a body onto its knees or hands while what already bears stays where it is.
 *
 * A knee that leads lands halfway, over a foot that has stepped back for it. The
 * other foot leaves the floor then and its knee lands with the stage. A palm that
 * a stage names lands halfway as well. Every other bearing of the rest lands with it.
 */
export function prepareFloorStance(props: {
  action: IHumanAction;
  rig: IRig;
  floor: number;
  from: IFloorState;
  stage: IFloorStage;
}): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { action: { row }, rig, floor, from, stage } = props;
  const { rest, lead } = stage;
  const times: Map<string, number> = new Map();
  function name(second: number): string {
    const key: string = "floor" + second;
    times.set(key, second);
    return key;
  }
  const start: string = name(from.second), end: string = name(stage.second);
  const middle: string = name(from.second + (stage.second - from.second) / 2);
  const kneeling: boolean = from.bearings.some(({ part }): boolean =>
    part.endsWith("LowerLeg"),
  );
  function bears(
    list: readonly IFloorBearing[],
    part: IFloorBearing["part"],
  ): boolean {
    return list.some((item): boolean => item.part === part);
  }

  const contacts: Base.ISupportContact<string>[] = [];
  function knee(side: AutoMovieHumanSide, landed?: string): void {
    const window: { start?: string } = landed === undefined
      ? {}
      : { start: landed };
    contacts.push({ effector: { type: "knee", side }, ...window });
  }
  function toe(side: AutoMovieHumanSide, landed?: string): void {
    const window: { start?: string } = landed === undefined
      ? {}
      : { start: landed };
    if (bears(rest.bearings, `${side}Foot`))
      contacts.push({ effector: { type: "foot", side, point: "toe" }, ...window });
  }
  if (kneeling || !lead) for (const side of SIDES) {
    knee(side);
    if (bears(from.bearings, `${side}Foot`)) toe(side);
  }
  else {
    const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
    contacts.push(
      { effector: { type: "foot", side: lead }, end: start },
      { effector: { type: "foot", side: trail }, end: middle },
    );
    toe(lead, name(from.second + (stage.second - from.second) / 4));
    knee(lead, middle);
    toe(trail, end);
    knee(trail, end);
  }
  for (const side of SIDES) {
    const hand: IFloorBearing["part"] = `${side}Hand`;
    if (!bears(rest.bearings, hand)) {
      if (stage.palms.includes(side))
        contacts.push({ effector: { type: "hand", side }, start: middle });
    } else contacts.push({ effector: { type: "hand", side }, ...(bears(from.bearings, hand) ? {} : { start: end }) });
  }

  const support: Reader.IContact["support"] = { kind: "ground", height: floor };
  const entry: readonly Reader.IContact[] = from.bearings.map(
    ({ part, kind, region }): Reader.IContact => ({
      performer: row.performer,
      action: row.action,
      part,
      kind,
      region,
      support,
      counterpart: null,
      start: from.second - 1,
      end: from.second,
    }),
  );
  const weighed: boolean = !!(rig.segments ?? rig.profile);
  return prepareStanceTrack(
    {
      row: {
        ...row,
        entryBase: kneeling ? "kneeling" : "standing",
        interval: { start: from.second, end: stage.second },
      },
      rig,
      times,
      entry,
      root: from.root,
      joints: from.joints,
      end: stage.second,
      bones: rig.resolve!({
        skeleton: rig.skeleton!.id,
        root: null,
        joints: [...from.joints],
      }),
      station: (): undefined => undefined,
    },
    {
      contacts,
      ends: "kneeling",
      balance: stage.free || !weighed ? "free" : "static",
      keys: [
        {
          time: end,
          posture: {
            pitch: rest.pitch - levelAttitude(from.root.rotation).pitch,
            roll: 0,
            yaw: 0,
            lift: 0,
            joints: rest.joints,
          },
        },
      ],
    },
    entry,
  );
}
