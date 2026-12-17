import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmWrestle,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
  IAutoMovieMotionMeetingTiming,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareFrame } from "../hand-placement/human-hand/prepareFrame";
import { prepareReach } from "../hand-placement/human-hand/prepareReach";
import { readHumanPropBinding } from "../human-performance-reading/readHumanPropBinding";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import type { IHumanMaterialContactFace } from "../material-contact/geometry/IHumanMaterialContactFace";
import { TABLETOP_COSINE } from "../material-contact/geometry/TABLETOP_COSINE";
import { prepareHumanMaterialContactBody } from "../material-contact/geometry/prepareHumanMaterialContactBody";
import { prepareHumanMaterialContactPoint } from "../material-contact/geometry/prepareHumanMaterialContactPoint";
import { prepareHumanMaterialContactWorld } from "../material-contact/geometry/prepareHumanMaterialContactWorld";
import type { IHumanMaterialContactSnapshot } from "../material-contact/site/IHumanMaterialContactSnapshot";
import type { IHumanPreparedMaterialContactSite } from "../material-contact/site/IHumanPreparedMaterialContactSite";
import { prepareHumanMaterialContact } from "../material-contact/site/prepareHumanMaterialContact";
import { readHumanMaterialContactSnapshot } from "../material-contact/site/readHumanMaterialContactSnapshot";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { UP } from "../reference-frames/UP";
import { prepareHumanTrunkPosePivot } from "../trunk-pose/prepareHumanTrunkPosePivot";
import type { IArmWrestleElbowPlacement } from "./IArmWrestleElbowPlacement";
import type { IArmWrestleElbowTrial } from "./IArmWrestleElbowTrial";
import type { IArmWrestleSurface } from "./IArmWrestleSurface";
import type { IArmWrestleTabletop } from "./IArmWrestleTabletop";

/**
 * Fit a joined palm frame and two seated elbow bearings on their finite faces.
 * The elbow remains on the horizontal section of its wrist-centred forearm
 * sphere. The least seated pitch fit places the upper arm on that joint.
 *
 * WAF rules §8.3.1 supply the requirement that the elbow keeps material
 * contact. The joint test follows MoveIt2's validity-before-admission model
 * while reusing the motion engine's ordinary rig fit and material queries.
 * @see https://www.waf-armwrestling.com/wp-content/uploads/2026/10/2026-WAF-Rules.pdf#page=18
 * @see https://github.com/moveit/moveit2/blob/7c7fcaefc/moveit_core/robot_state/src/robot_state.cpp#L1612-L1628
 */
export function prepareTabletopArmWrestle(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanArmWrestle.IParams,
  pads: Readonly<Record<IAutoMovieMotionHumanArmWrestle.Role, IAutoMovieMotionHumanArmWrestle.IParamsPad>>,
): NonNullable<IAutoMovieMotionMeetingKind["tabletop"]> {
  type Placement = IAutoMovieResult<IArmWrestleElbowPlacement, IAutoMovieMotionError, null>;
  interface ITurnMiss {
    ratio: number;
    errors: readonly IAutoMovieMotionError[];
  }
  type Direction = "reflected" | "shoulder" | "palm" | "between";
  type Pad = IAutoMovieMotionHumanArmWrestle.IParamsPad;
  type Opening = (
    point: string,
  ) => IHumanPreparedMaterialContactSite | undefined;
  return (
    roles: readonly IAutoMovieMotionMeetingRole[],
    instants: IAutoMovieMotionMeetingTiming,
  ): IAutoMovieResult<IArmWrestleTabletop, IAutoMovieMotionError, null> => {
    const loser: IAutoMovieMotionMeetingRole | undefined = roles.find(
      ({ name }: IAutoMovieMotionMeetingRole): boolean => name === "loser",
    );
    const winner: IAutoMovieMotionMeetingRole | undefined = roles.find(
      ({ name }: IAutoMovieMotionMeetingRole): boolean => name === "winner",
    );
    if (loser === undefined || winner === undefined ||
        loser.seated !== true || winner.seated !== true ||
        loser.entry === undefined || winner.entry === undefined)
      return { success: false, value: null, errors: [toHumanMotionError({
        kind: "participant", axis: "roles", value: roles.map((
          { subject }: IAutoMovieMotionMeetingRole,
        ): string => subject),
        performer: context.subject,
        reason: "arm wrestling needs a seated winner and loser",
        fix: "seat both performers at the table before their contest",
      }, instants.stroke)] };
    // Roles can name the same prop and even the same face. Read each prop
    // at the shared stroke and report each refused face only once.
    const deck: ReturnType<typeof opening> = opening(
      props.surface,
      instants,
      context.subject,
    );
    const loserPad: ReturnType<typeof opening> = pads.loser.prop === props.surface.prop
      ? deck
      : opening(pads.loser, instants, loser.subject);
    const winnerPad: ReturnType<typeof opening> = pads.winner.prop === props.surface.prop
      ? deck
      : pads.winner.prop === pads.loser.prop
        ? loserPad
        : opening(pads.winner, instants, winner.subject);
    const table: ReturnType<typeof surface> = surface(
      deck,
      props.surface,
      instants,
      context.subject,
    );
    const a: ReturnType<typeof surface> = loserPad === deck && pads.loser.point === props.surface.point
      ? table
      : surface(loserPad, pads.loser, instants, loser.subject);
    const b: ReturnType<typeof surface> = winnerPad === deck && pads.winner.point === props.surface.point
      ? table
      : winnerPad === loserPad && pads.winner.point === pads.loser.point
        ? a
        : surface(winnerPad, pads.winner, instants, winner.subject);
    const openings: ReturnType<typeof surface>[] = [...new Set([table, a, b])];
    if (!table.success || !a.success || !b.success)
      return withContactWarnings({
        success: false,
        value: null,
        errors: openings.flatMap((
          outcome: ReturnType<typeof surface>,
        ): IAutoMovieMotionError[] =>
          outcome.success ? [] : [...outcome.errors]),
      }, ...openings);
    const centre: IAutoMovieVector3 = {
      ...props.table,
      y: table.value.face.frame.position.y,
    };
    if (
      prepareHumanMaterialContactPoint(table.value.face)(centre) ===
      undefined
    )
      return withContactWarnings(refuse("table", props.table, "the clasp centre projects outside the table face", instants.stroke), ...openings);

    const across = AutoMovieCoreVector3.horizontal(
      AutoMovieCoreVector3.subtract(winner.posture.root, loser.posture.root),
    );
    if (AutoMovieCoreVector3.length(across) <= AutoMovieCoreFilmTolerance.SITE)
      return withContactWarnings(refuse("table", props.table, "the seated performers have no distinct sides of the table", instants.stroke), ...openings);
    const normal = AutoMovieCoreVector3.normalize(across);
    const reverse = AutoMovieCoreVector3.scale(normal, -1);
    // Both palms meet at one height. The wrist starts above the elbow
    // by the rise of a forearm inclined through the requested pin angle.
    // Include the pad's material radius and the offset from wrist to palm.
    const rise: number = Math.sin(props.pin * Math.PI / 180);
    function anchors(role: IAutoMovieMotionMeetingRole) {
      const reach = prepareReach(role.body, "right", "palm", "flat");
      return (outward: IAutoMovieVector3): IAutoMovieMotionHumanHand.IWrist => reach(
        {
          point: centre,
          normal: outward,
          forward: UP,
        },
      );
    }
    const losing = anchors(loser);
    const winning = anchors(winner);
    const left = losing(normal);
    const right = winning(reverse);
    const firstBase: number = a.value.face.frame.position.y +
      loser.body.measure.forearmRadius - left.point.y;
    const secondBase: number = b.value.face.frame.position.y +
      winner.body.measure.forearmRadius - right.point.y;
    const { timing, sway, pin } = props;
    const go: number = instants.stroke + timing.ready;
    const turn: number = go + timing.struggle;
    const inverse = AutoMovieCoreMotionSampling.prepareMinimumJerkTime();
    const angles: Map<number, number> = new Map([
      [pin, turn + timing.press],
      [pin / 2, turn + timing.press / 2],
    ]);
    if (sway > 0) {
      angles.set(sway, go + timing.struggle * inverse(0.25));
      angles.set(-sway, go + timing.struggle * inverse(0.75));
    }
    // The two right hands can meet obliquely or edge-on to the table.
    // Yaw changes the wrist attitude and horizontal offset, never its rise.
    const side = AutoMovieCoreVector3.cross(UP, normal);
    const challenge = prepareFit(loser, a.value, normal, instants.stroke);
    const defend = prepareFit(winner, b.value, reverse, instants.stroke);
    const planes = [
      normal,
      AutoMovieCoreVector3.normalize(AutoMovieCoreVector3.add(normal, side)),
      side,
    ].map((outward) => {
      const opposite = AutoMovieCoreVector3.scale(outward, -1);
      return {
        outward,
        opposite,
        fitLoser: challenge(outward, outward === normal ? left : losing(outward)),
        fitWinner: defend(opposite, outward === normal ? right : winning(opposite)),
      };
    });
    const firstTurn = prepareTurn(loser);
    const secondTurn = prepareTurn(winner);
    let rejected: IAutoMovieMotionError[] | undefined;
    let nearest: ITurnMiss | undefined;
    let accepted: IAutoMovieResult.ISuccess<IArmWrestleTabletop, IAutoMovieMotionError> | undefined;
    // Both forearms start above their pads. Try the elevation of the pin,
    // its complement and the vertical reach limit. At each height the
    // wrist-centred elbow circle has a shoulder and a palm meridian.
    const heights: number[] = Array.from(
      new Set(
        [rise, Math.cos(props.pin * Math.PI / 180), 1].map(
          (elevation: number): number =>
            Math.min(
              firstBase + loser.body.measure.forearm * elevation,
              secondBase + winner.body.measure.forearm * elevation,
            ),
        ),
      ),
    );
    const scores: Map<number, number> = new Map();
    for (const height of heights) {
      scores.set(height, trial(height));
      if (accepted !== undefined) return accepted;
    }
    // Between the geometric landmarks, minimize the worse of the two
    // players' normalized turn errors (Brent 1973, chapter 5). A pose
    // without both bearings is infeasible. Keep only a fully admitted pair.
    heights.sort((x: number, y: number): number => x - y);
    const intervals = heights.slice(1).map((high: number, index: number) => ({
      low: heights[index]!,
      high,
      score: Math.min(scores.get(heights[index]!)!, scores.get(high)!),
    }));
    intervals.sort((x, y): number => x.score - y.score);
    for (const { low, high } of intervals) {
      if (high - low <= AutoMovieCoreFilmTolerance.REFINEMENT) continue;
      AutoMovieCoreMath.bracketedMinimum(
        trial,
        low,
        high,
        AutoMovieCoreFilmTolerance.REFINEMENT,
      );
      if (accepted !== undefined) return accepted;
    }
    return withContactWarnings({
      success: false, value: null,
      errors: nearest !== undefined ? nearest.errors :
        (rejected ?? [...refuse("clasp", props.table, "the elbow supports do not define a turn axis", instants.stroke).errors]),
    }, ...openings);

    function trial(lift: number): number {
      if (accepted !== undefined) return 0;
      let score = Infinity;
      for (const plane of planes) {
        score = Math.min(score, pair(lift, plane));
        if (accepted !== undefined) break;
      }
      return score;
    }

    function pair(lift: number, plane: (typeof planes)[number]): number {
      const { fitLoser, fitWinner, outward, opposite } = plane;
      let best: number = Infinity;
      const position: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
        centre,
        UP,
        lift,
      );
      type Placed = Extract<Placement, { success: true }>;
      const losers: Placed[] = [];
      const winners: Placed[] = [];
      for (
        const direction of
        ["reflected", "shoulder", "palm", "between"] as const
      ) {
        const first = fitLoser(position, lift, direction);
        const second = fitWinner(position, lift, direction);
        if (!first.success || !second.success)
          rejected ??= [first, second].flatMap((
            outcome: Placement,
          ): IAutoMovieMotionError[] =>
            outcome.success ? [] : [...outcome.errors]);
        if (first.success) losers.push(first);
        if (second.success) winners.push(second);
        // Only a newly admitted elbow can create a new pair.
        for (const challenger of losers) for (const champion of winners) {
          if (challenger !== first && champion !== second) continue;
          const one = challenger.value;
          const two = champion.value;
          const axis = AutoMovieCoreVector3.subtract(two.elbow, one.elbow);
          if (
            AutoMovieCoreVector3.length(axis) <=
            AutoMovieCoreFilmTolerance.SITE
          )
            continue;
          const rotate = AutoMovieCoreQuaternion.prepareAxisAngle(axis);
          const warnings: IAutoMovieMotionError[] = [];
          const firstMiss: ITurnMiss | undefined = firstTurn(
            one,
            rotate,
            angles,
            warnings,
          );
          if (firstMiss?.ratio === Infinity) {
            nearest ??= firstMiss;
            continue;
          }
          if (
            firstMiss !== undefined &&
            best < Infinity &&
            firstMiss.ratio >= best
          )
            continue;
          const secondMiss: ITurnMiss | undefined = secondTurn(
            two,
            rotate,
            angles,
            warnings,
          );
          const failure: ITurnMiss | undefined =
            secondMiss === undefined || (firstMiss !== undefined && firstMiss.ratio >= secondMiss.ratio)
              ? firstMiss
              : secondMiss;
          if (failure !== undefined) {
            best = Math.min(best, failure.ratio);
            if (nearest === undefined || failure.ratio < nearest.ratio)
              nearest = failure;
            continue;
          }
          accepted = withContactWarnings({
            success: true,
            value: {
              frames: { loser: palm(position, outward), winner: palm(position, opposite) },
              elbows: { loser: one.support, winner: two.support },
              poses: { loser: one.pose, winner: two.pose },
              pitch: { loser: one.pitch, winner: two.pitch },
              bearings: { loser: one.bearing, winner: two.bearing },
            },
          }, ...openings, challenger, champion, { warnings });
          return 0;
        }
      }
      return best;
    }

    function palm(
      position: IAutoMovieVector3,
      outward: IAutoMovieVector3,
    ): IAutoMovieRigidTransform {
      return {
        position,
        rotation: AutoMovieCoreMath.quaternionFromBasis(
          AutoMovieCoreVector3.cross(outward, UP),
          outward,
          UP,
        ),
      };
    }
  };

  /** Check the moving clasp on the same displayed arm that bears on the pad. */
  function prepareTurn(role: IAutoMovieMotionMeetingRole) {
    const resolve = prepareResolveHumanPosture(role.body);
    const read = preparePoseBones(role.body, ["rightLowerArm", "rightHand"]);
    const lean = prepareHumanTrunkPosePivot(role.body);
    return (
      placed: IArmWrestleElbowPlacement,
      rotate: ReturnType<typeof AutoMovieCoreQuaternion.prepareAxisAngle>,
      angles: ReadonlyMap<number, number>,
      warnings: IAutoMovieMotionError[],
    ): ITurnMiss | undefined => {
      const set = lean(role.entry!.posture, { pitch: placed.pitch, roll: 0 });
      const wrist = placed.wrist;
      const offset = AutoMovieCoreVector3.subtract(
        wrist.worldPosition,
        placed.elbow,
      );
      let worst: ITurnMiss | undefined;
      for (const [angle, time] of angles) {
        const spin = rotate(angle);
        const point = AutoMovieCoreVector3.add(
          placed.elbow,
          AutoMovieCoreQuaternion.rotateVector(spin, offset),
        );
        const rotation = AutoMovieCoreQuaternion.multiply(
          spin,
          wrist.worldRotation,
        );
        const resolved: ReturnType<typeof resolve> = resolve({
          ...set,
          limbs: {
            ...set.limbs,
            rightArm: { point, rotation, bend: placed.elbow, elbow: "placed" },
          },
        });
        if (resolved.admission?.success === false)
          return { ratio: Infinity, errors: resolved.admission.errors };
        if (resolved.admission?.warnings !== undefined)
          warnings.push(...resolved.admission.warnings);
        const bones = read(resolved.pose);
        const elbow = bones[AutoMovieCoreBoneIndex.rightLowerArm]!.worldPosition;
        const hand = bones[AutoMovieCoreBoneIndex.rightHand]!;
        const bearing = placed.bearing.read(bones);
        const distance = AutoMovieCoreVector3.distance(
          hand.worldPosition,
          point,
        );
        const attitude = AutoMovieCoreQuaternion.angle(hand.worldRotation, rotation) * 180 /
          Math.PI;
        const support: number = bearing === undefined ? Infinity : Math.max(
          AutoMovieCoreVector3.distance(elbow, placed.elbow) / AutoMovieCoreFilmTolerance.SITE,
          bearing.clearance / AutoMovieCoreFilmTolerance.SITE,
          -bearing.clearance / AutoMovieCoreFilmTolerance.RIGID,
        );
        const ratio: number = Math.max(
          support,
          distance / AutoMovieCoreFilmTolerance.SITE,
          attitude / AutoMovieCoreFilmTolerance.SITE_ATTITUDE,
        );
        if (ratio > (worst?.ratio ?? 1))
          worst = {
            ratio,
            errors: support === ratio
              ? refuse("pin", angle, "the turn breaks the elbow bearing", time, role.subject, elbow).errors
              : refuse("clasp", angle, `the wrist misses the ${angle} degree turn by ${distance} m and ${attitude} degrees`,
                  time, role.subject, hand.worldPosition).errors,
          };
      }
      return worst;
    };
  }

  function opening(
    pad: Pad,
    instants: IAutoMovieMotionMeetingTiming,
    performer: string,
  ): IAutoMovieResult<Opening, IAutoMovieMotionError, null> {
    const bound: ReturnType<typeof readHumanPropBinding> =
      readHumanPropBinding(context, pad.prop, instants.stroke - context.offset);
    if (!bound.success) return bound;
    const reader: IAutoMovieMotionHumanPropReader = bound.value;
    if (reader.restsThrough?.(instants.relax) !== true)
      return refuse("surface", pad, "the contest needs a stationary finite receiving face", instants.stroke, performer);
    const sample: IHumanMaterialContactSnapshot | undefined =
      reader.snapshot === undefined && reader.prepareSite !== undefined
        ? undefined
        : readHumanMaterialContactSnapshot(reader, instants.stroke);
    return {
      ...bound,
      value: (point: string): IHumanPreparedMaterialContactSite | undefined =>
        prepareHumanMaterialContact(reader, point)(instants.stroke, sample),
    };
  }

  function surface(
    openedProp: ReturnType<typeof opening>,
    pad: Pad,
    instants: IAutoMovieMotionMeetingTiming,
    performer: string,
  ): IAutoMovieResult<IArmWrestleSurface, IAutoMovieMotionError, null> {
    if (!openedProp.success) return openedProp;
    const site: IHumanPreparedMaterialContactSite | undefined = openedProp.value(
      pad.point,
    );
    if (site === undefined)
      return refuse("surface", pad, "the contest needs a stationary finite receiving face", instants.stroke, performer);
    const opened: ReturnType<typeof site.opening> = site.opening();
    if (!opened.success) return { ...opened, value: null };
    const face: IHumanMaterialContactFace = opened.value;
    const up: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      face.frame.rotation,
      UP,
    );
    if (AutoMovieCoreVector3.dot(up, UP) < TABLETOP_COSINE)
      return withContactWarnings(refuse("surface", pad, "the receiving face does not point up", instants.stroke, performer), opened);
    return { ...opened, value: { site, face } };
  }

  function prepareFit(
    role: IAutoMovieMotionMeetingRole,
    { site, face }: IArmWrestleSurface,
    tableAxis: IAutoMovieVector3,
    time: number,
  ): (
    normal: IAutoMovieVector3,
    anchor: IAutoMovieMotionHumanHand.IWrist,
  ) => (
    palm: IAutoMovieVector3,
    lift: number,
    direction: Direction,
  ) => Placement {
    const { body } = role;
    const entry = role.entry!;
    const shoulder = role.bones[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition;
    const lean = prepareHumanTrunkPosePivot(body);
    const shoulderAt = preparePoseBones(body, ["rightUpperArm"]);
    const shoulders = new Map<number, IAutoMovieVector3>();
    const resolve = prepareResolveHumanPosture(body);
    const entered: IAutoMovieMotionHumanPosture = entry.posture;
    const onFace = prepareHumanMaterialContactPoint(face);
    const world = prepareHumanMaterialContactWorld(face);
    const read = preparePoseBones(body, ["rightLowerArm", "rightHand"]);
    const readPalm = prepareFrame(body, "right", "palm", "flat");
    const material: ReturnType<typeof prepareHumanMaterialContactBody> =
      prepareHumanMaterialContactBody(
        body,
        ["rightLowerArm"],
        site.prepareContact(),
      );
    if (!material.success) return () => (): Placement => material;
    const contact: typeof material.value = material.value;
    const initialY: number = face.frame.position.y + body.measure.forearmRadius;
    return (normal, anchor) => {
      const inPlane = AutoMovieCoreVector3.horizontal(
        AutoMovieCoreVector3.subtract(shoulder, anchor.point),
      );
      // Spread the elbow outside the wrist-to-shoulder line as far as
      // the inward palm axis lies inside it. Reflection in that line keeps
      // the elbow on the forearm circle and frees the wrist to turn.
      const inward: IAutoMovieVector3 = AutoMovieCoreVector3.scale(normal, -1);
      const radial: IAutoMovieVector3 =
        AutoMovieCoreVector3.length(inPlane) > AutoMovieCoreFilmTolerance.SITE
          ? AutoMovieCoreVector3.normalize(inPlane)
          : inward;
      const reflected: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
        normal,
        radial,
        2 * AutoMovieCoreVector3.dot(inward, radial),
      );
      const sum = AutoMovieCoreVector3.add(radial, reflected);
      const between = AutoMovieCoreVector3.length(sum) > AutoMovieCoreFilmTolerance.SITE
        ? AutoMovieCoreVector3.normalize(sum)
        : radial;
      return (
        palm: IAutoMovieVector3,
        lift: number,
        direction: Direction,
      ): Placement => {
        const toward: IAutoMovieVector3 = direction === "shoulder"
          ? radial
          : direction === "palm"
            ? inward
            : direction === "between"
              ? between
              : reflected;
        const wrist: IAutoMovieMotionHumanHand.IWrist = {
          ...anchor,
          point: AutoMovieCoreVector3.addScaled(anchor.point, UP, lift),
        };
        const initial: ReturnType<typeof place> = place(initialY);
        if (!initial.success) return withContactWarnings(initial, material);
        // The nominal radius starts the fit. The actual collider supplies its
        // vertical correction where a fleshy elbow bears on the receiving face.
        const settled: ReturnType<typeof place> =
          Math.abs(initial.value.bearing.clearance) <= AutoMovieCoreFilmTolerance.REFINEMENT
            ? initial
            : place(initialY - initial.value.bearing.clearance);
        if (!settled.success)
          return withContactWarnings(settled, material, initial);
        if (settled.value.bearing.clearance > AutoMovieCoreFilmTolerance.SITE ||
            settled.value.bearing.clearance < -AutoMovieCoreFilmTolerance.RIGID)
          return withContactWarnings(refuse("clasp", role.subject, "the planted elbow is outside the material contact tolerance", time, role.subject), material, initial, settled === initial ? undefined : settled);
        return withContactWarnings(
          {
            success: true,
            value: {
              pose: settled.value.pose,
              elbow: settled.value.elbow,
              wrist: settled.value.wrist,
              support: {
                ...face.frame,
                position: world(settled.value.bearing.point),
              },
              pitch: settled.value.pitch,
              bearing: {
                support: site.support,
                material: settled.value.bearing,
                read: measure,
              },
            },
          },
          material,
          settled,
        );

        function measure(
          bones: IAutoMovieResolvedBones,
        ): ReturnType<typeof contact> {
          return contact(bones, face.frame);
        }

        function place(
          elbowY: number,
        ): IAutoMovieResult<IArmWrestleElbowTrial, IAutoMovieMotionError, null> {
          const sq = body.measure.forearm ** 2 - (wrist.point.y - elbowY) ** 2;
          if (sq < 0)
            return refuse("clasp", role.subject, "the clasp is above the braced forearm's reach", time, role.subject);
          const elbow = AutoMovieCoreVector3.addScaled(
            { ...wrist.point, y: elbowY },
            toward,
            Math.sqrt(sq),
          );
          if (onFace(elbow) === undefined)
            return refuse("surface", role.subject, "the shoulder-side elbow point falls outside its receiving face", time, role.subject);
          const towardTable = AutoMovieCoreVector3.dot(AutoMovieCoreVector3.subtract(elbow, shoulder), tableAxis) >=
            0;
          const reach: ReturnType<typeof AutoMovieCoreMath.bracketedMinimum> = AutoMovieCoreMath.bracketedMinimum(
            miss,
            towardTable ? 0 : -90,
            towardTable ? 90 : 0,
            AutoMovieCoreRomTolerance,
          );
          if (reach.value > AutoMovieCoreFilmTolerance.SITE)
            return refuse(
              "clasp", role.subject,
              `the seated shoulder does not close its upper arm onto the elbow point (${(reach.value * 1000).toFixed(1)} mm gap at ${reach.at.toFixed(2)} degrees of pitch)`,
              time, role.subject, elbow,
            );
          const set = leaning(reach.at);
          const resolved: ReturnType<typeof resolve> = resolve({
            ...set,
            limbs: {
              ...set.limbs,
              rightArm: {
                point: wrist.point,
                rotation: wrist.rotation,
                bend: elbow,
                elbow: "placed",
              },
            },
          });
          if (resolved.admission?.success === false) return resolved.admission;
          const { pose } = resolved;
          const bones = read(pose);
          const lower = bones[AutoMovieCoreBoneIndex.rightLowerArm]!;
          const reached = bones[AutoMovieCoreBoneIndex.rightHand]!;
          const shown = readPalm(bones);
          const bearing = measure(bones);
          if (AutoMovieCoreVector3.distance(lower.worldPosition, elbow) > AutoMovieCoreFilmTolerance.SITE ||
              AutoMovieCoreVector3.distance(reached.worldPosition, wrist.point) > AutoMovieCoreFilmTolerance.SITE ||
              AutoMovieCoreVector3.distance(shown.point, palm) > AutoMovieCoreFilmTolerance.SITE ||
              AutoMovieCoreVector3.dot(shown.normal, normal) < TABLETOP_COSINE ||
              AutoMovieCoreVector3.dot(shown.forward, UP) < TABLETOP_COSINE ||
              bearing === undefined)
            return refuse("clasp", role.subject, "the solved palm and elbow cannot share the authored key within the film contact bounds", time, role.subject);
          return withContactWarnings(
            {
              success: true,
              value: {
                pose,
                bearing,
                pitch: reach.at,
                elbow: lower.worldPosition,
                wrist: reached,
              },
            },
            resolved.admission,
          );

          function leaning(pitch: number): IAutoMovieMotionHumanPosture {
            return lean(entered, { pitch, roll: 0 });
          }
          function miss(pitch: number): number {
            let at = shoulders.get(pitch);
            if (at === undefined) {
              at = shoulderAt(
                resolve(leaning(pitch)).pose,
              )[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition;
              shoulders.set(pitch, at);
            }
            return Math.abs(
              AutoMovieCoreVector3.distance(at, elbow) - body.measure.upperArm,
            );
          }
        }
      };
    };
  }

  function refuse(
    axis: string,
    value: unknown,
    reason: string,
    time: number,
    performer: string = context.subject,
    point?: IAutoMovieVector3,
  ): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
    return { success: false, value: null, errors: [toHumanMotionError({
      kind: axis === "surface" ? "affordance" : "reach", axis, value, reason, performer,
      fix: "put both seats and the clasp within reach of the receiving table faces",
    }, time, point)] };
  }
}
