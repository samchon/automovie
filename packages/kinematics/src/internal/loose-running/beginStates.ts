import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import {
  AutoMoviePhysicsImpact,
  type AutoMoviePhysicsLooseSimulation,
} from "@automovie/physics";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { findingsOf } from "../finding-placing/findingsOf";
import { tellAt } from "../finding-placing/tellAt";
import { readPose } from "../frame-moving/readPose";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { handedState } from "../staging-opening/handedState";
import type { IStrike } from "../strike-resolving/IStrike";
import { placeImpact } from "../strike-resolving/placeImpact";
import { strikesAt } from "../strike-resolving/strikesAt";
import { writeImpact } from "../strike-resolving/writeImpact";
import type { ILooseRequest } from "./ILooseRequest";
import { looseLinks } from "./looseLinks";
import { poseBegun } from "./poseBegun";
import { restOnRoot } from "./restOnRoot";
import { stateOfRoot } from "./stateOfRoot";

/**
 * Tell where loose things are and how they move at the second at which they begin together.
 *
 * What was moved by itself before goes on, also from the end of an earlier motion. Anything else is as its body has it at that second: the
 * links behind loose joints at the values of these, and a part of points in the shape that its rig
 * lays, carried along by the root. A link that came off before stays off, and a closed loop
 * of joints that was open when the body began stays open.
 *
 * @param props.known States at that second of what was already moved.
 * @param props.tell Takes the findings, each at its body.
 */
export function beginStates(props: {
  readonly timed: ITimed;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly members: readonly ILooseRequest.IMember[];
  readonly second: number;
  readonly known: readonly IState[];
  readonly tell: IPasses["tell"];
}): readonly IState[] {
  const { timed, pieces, members, second, known } = props;
  const partedVelocities: ReadonlyMap<number, NonNullable<IAutoMovieResolvedPose.IBody["velocity"]>> =
    resolvePartingVelocities(props);
  return members.flatMap(({ part }): readonly IState[] => {
    const before: IState | undefined = known.find((one) => one.part.body === part.body && one.part.loose === part.loose);
    if (before !== undefined) {
      const parted = part.loose === null ? partedVelocities.get(part.body) : undefined;
      if (parted === undefined) return [before];
      return [
        {
          ...before,
          speeds: Float64Array.of(
            parted.linear.x,
            parted.linear.y,
            parted.linear.z,
            parted.angular.x,
            parted.angular.y,
            parted.angular.z,
          ),
          memory: new Float64Array(0),
        },
      ];
    }
    const tell: IPasses["tell"] = tellAt(props, ["bodies", part.body]);
    const handed: ReturnType<typeof handedState> = handedState(timed, part, second);
    if (handed !== null) {
      findingsOf(handed).forEach(tell);
      return [handed.value];
    }
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose.IBody | null> = poseBegun(timed, pieces, part.body, second);
    if (!pose.success) pose.errors.forEach(tell);
    // The simulation lays what comes without a state, and tells it.
    if (!pose.success || pose.value === null) return [];
    const parted = part.loose === null ? partedVelocities.get(part.body) : undefined;
    const root: IState = stateOfRoot(
      parted === undefined ? pose.value : { ...pose.value, velocity: parted },
    );
    if (part.loose === null) return [root];

    const { rig } = timed.staging.bodies[part.body]!;
    const loose = rig.rig.loose![part.loose]!;
    if (loose.type === "joints") {
      const swept: IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> = timed.passes.sweepTree({ rig, pose: pose.value, want: { velocities: true } });
      if (!swept.success) {
        swept.errors.forEach(tell);
        return [];
      }
      const { frames, velocities } = swept.value;
      const links: readonly number[] = looseLinks(rig, part.loose);
      const opened: readonly number[] = timed.staging.bodies[part.body]!.start?.loose?.opened ?? [];
      return [
        {
          ...root,
          part,
          places: Float64Array.from(links.flatMap((link) => [...frames.subarray(7 * link, 7 * link + 7)])),
          speeds: Float64Array.from(links.flatMap((link) => [...velocities!.subarray(6 * link, 6 * link + 6)])),
          ...partedOf(pose.value, links),
          ...(opened.length === 0 ? {} : { opened }),
        },
      ];
    }
    return [{ ...root, part, ...restOnRoot(loose, pose.value) }];
  });

  function partedOf(
    { body, values, parted = [] }: IAutoMovieResolvedPose.IBody,
    links: readonly number[],
  ): Pick<IState, "parted"> {
    const off = parted.filter(({ link }) => links.includes(link));
    if (off.length === 0) return {};
    return {
      parted: off.map(({ link }) => {
        const { first, count } = timed.staging.bodies[body]!.rig.links[link]!;
        return { link, values: values.slice(first, first + count) };
      }),
    };
  }
}

type IState = AutoMoviePhysicsLooseSimulation.IState;

/**
 * Resolve any declared relation parting (`end.speed > 0`) at `second` for newly-starting free
 * bodies, so they begin their loose run with the momentum-conserving parting velocity.
 */
function resolvePartingVelocities({
  timed,
  pieces,
  members,
  second,
  known,
  tell,
}: {
  readonly timed: ITimed;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly members: readonly ILooseRequest.IMember[];
  readonly second: number;
  readonly known: readonly IState[];
  readonly tell: IPasses["tell"];
}): ReadonlyMap<number, NonNullable<IAutoMovieResolvedPose.IBody["velocity"]>> {
  const freeBodies: Set<number> = new Set();
  for (const { part } of members) {
    if (part.loose !== null) continue;
    if (handedState(timed, part, second) !== null) continue;
    freeBodies.add(part.body);
  }
  if (freeBodies.size === 0) return new Map();
  const atSecond: readonly IStrike[] = strikesAt(timed).get(second) ?? [];
  const parting: readonly IStrike[] = atSecond.filter(
    (strike) =>
      strike.kind === "end" &&
      (freeBodies.has(strike.a.body) || freeBodies.has(strike.b.body)),
  );
  if (parting.length === 0) return new Map();
  const { passes, staging } = timed;
  const left: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
    passes,
    staging,
    pieces,
    bodies: staging.bodies.keys(),
    second,
    side: "left",
  });
  if (!left.success) return new Map();
  const others: readonly number[] = [...staging.bodies.keys()].filter(
    (body) => !left.value.bodies.some((one) => one.body === body),
  );
  const right: IAutoMovieStagingResult<IAutoMovieResolvedPose> =
    others.length === 0
      ? { success: true, value: { bodies: [] } }
      : readPose({
          passes,
          staging,
          pieces,
          bodies: others,
          second,
          side: "right",
        });
  if (!right.success) return new Map();
  const knownByBody: Map<number, IState> = new Map(
    known
      .filter(({ part }) => part.loose === null)
      .map((state) => [state.part.body, state]),
  );
  const pose: IAutoMovieResolvedPose = {
    bodies: [...left.value.bodies, ...right.value.bodies]
      .sort((a, b) => a.body - b.body)
      .map((entry): IAutoMovieResolvedPose.IBody => {
        const state: IState | undefined = knownByBody.get(entry.body);
        if (state === undefined) return entry;
        const p = state.places;
        const s = state.speeds;
        return {
          ...entry,
          root: {
            position: { x: p[0]!, y: p[1]!, z: p[2]! },
            rotation: { x: p[3]!, y: p[4]!, z: p[5]!, w: p[6]! },
          },
          velocity: {
            linear: { x: s[0]!, y: s[1]!, z: s[2]! },
            angular: { x: s[3]!, y: s[4]!, z: s[5]! },
          },
        };
      }),
  };
  const written = writeImpact(
    timed,
    pieces,
    pose,
    parting,
    parting.map(() => null),
  );
  if (!written.success) return new Map();
  const impact = AutoMoviePhysicsImpact.resolve(written.value.request);
  findingsOf(impact).forEach((finding) =>
    tell(
      placeImpact(
        staging,
        written.value.request,
        parting[0]!.statement,
        finding,
      ),
    ),
  );
  if (!impact.value) return new Map();
  const velocities: Map<number, NonNullable<IAutoMovieResolvedPose.IBody["velocity"]>> = new Map();
  for (const [index, one] of written.value.bodies.entries()) {
    const body: number = one.pose.body;
    if (!freeBodies.has(body)) continue;
    const after = impact.value.bodies[index]!;
    velocities.set(body, { linear: after.linear, angular: after.angular });
  }
  return velocities;
}
