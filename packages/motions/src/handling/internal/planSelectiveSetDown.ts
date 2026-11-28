import {
  AutoMovieEngineMotionSampling,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanDigit,
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSelectiveSetDown,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../compose/internal/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPerformanceContacts } from "../../perform/internal/HumanPerformanceContacts";
import { HumanPropFrame } from "../../perform/internal/HumanPropFrame";
import { HumanHand } from "../../posture/internal/HumanHand";
import { HumanLimbFit } from "../../posture/internal/HumanLimbFit";
import { HumanMaterialContact } from "../../posture/internal/HumanMaterialContact";
import { mixHumanPosture } from "../../posture/internal/mixHumanPosture";
import { poseBones } from "../../posture/internal/poseBones";
import { HumanGrip } from "./HumanGrip";
import { HumanPrehension } from "./HumanPrehension";
import { prepareSelectiveSetDownGrip } from "./prepareSelectiveSetDownGrip";
import { putDown } from "./putDown";

/*
 * Plan one hand's selective set-down: pinch the selected item, close the palm
 * on the retained item, land the selected item flush on the table mark and
 * open only the pinch. Both items keep their own rigid offsets in the wrist,
 * carried by their own grip windows, and the displayed hand and items are
 * checked against every unowned solid between the keys.
 */
export function planSelectiveSetDown(
  context: IAutoMovieMotionHumanActionContext,
  stage: IAutoMovieMotionHumanSelectiveSetDown.IStage,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, start } = context;
  const hand: typeof stage.hand = stage.hand;
  if (context.subject !== stage.performer || entry.holds[hand] !== undefined)
    throw refusal(
      "hand",
      "start with the assigned performer and a free working hand",
    );
  if (
    new Set([stage.selected.prop, stage.retained.prop, stage.table.prop])
      .size !== 3
  )
    throw refusal("items", "use two loose subjects and a separate fixed table");

  const chosen: ILoose = item(context, stage.selected);
  const keeper: ILoose = item(context, stage.retained);
  const table: IAutoMovieMotionHumanPropReader = context.prop(stage.table.prop);
  const face: HumanMaterialContact.IFace | undefined =
    table.prop.fixed === true &&
    table.prop.motion === undefined &&
    !articulated(table.prop)
      ? HumanMaterialContact.prepare(table, stage.table.face, start)?.at(start)
      : undefined;
  const tableShapes: readonly IAutoMoviePhysicalShape[] =
    table.snapshot?.(start).posed.shapes ?? table.prop.shapes ?? [];
  const tableFrame: IAutoMovieRigidTransform = table.frame(start);
  const mark: IAutoMovieVector3 = stage.table.mark;
  if (face === undefined || tableShapes.length === 0 || mark.y !== 0)
    throw refusal(
      "table",
      "name a fixed tabletop and a mark in its face plane",
    );
  if (
    !supported(chosen.shape, chosen.frame, face) ||
    !supported(keeper.shape, keeper.frame, face)
  )
    throw refusal(
      "table",
      "start each item on its own exposed face on the named table",
    );
  if (separation(chosen.frame, chosen.shape, keeper.frame, keeper.shape) <= GAP)
    throw refusal(
      "items",
      "leave independent material clearance between the loose items",
    );

  const grip: prepareSelectiveSetDownGrip.IGrip | undefined =
    prepareSelectiveSetDownGrip(body, hand, chosen.shape, keeper.shape);
  if (grip === undefined)
    throw refusal(
      "grip",
      "use items that fit an opposed pinch and a separate palm grip on this hand",
    );

  const first: IAutoMovieRigidTransform = HumanPropFrame.parent(
    chosen.frame,
    grip.selected,
  );
  const second: IAutoMovieRigidTransform = HumanPropFrame.parent(
    keeper.frame,
    grip.retained,
  );
  const stillHeld: IAutoMovieRigidTransform = HumanPropFrame.compose(
    second,
    grip.selected,
  );
  if (planeGap(stillHeld, chosen.shape, face) <= GAP)
    throw refusal(
      "retained.grip",
      "the first item must remain above the table when the second grip closes",
    );
  const destination: IAutoMovieRigidTransform | undefined = placingWrist(
    chosen,
    grip,
    keeper.shape,
    face,
    mark,
    second,
  );
  if (destination === undefined)
    throw refusal(
      "selected.release",
      "give the selected item a flush landing with the other item clear of the table",
    );

  const wristName: "leftHand" | "rightHand" = `${hand}Hand`;
  const wristBone: IAutoMovieResolvedBone = poseBones(
    body,
    entry.pose,
    undefined,
    new Set([wristName]),
  ).get(wristName)!;
  const home: IAutoMovieRigidTransform = HumanPropFrame.bone(wristBone);
  const lift: number =
    2 *
      Math.max(
        ...Object.values(chosen.shape.halfExtents),
        ...Object.values(keeper.shape.halfExtents),
      ) +
    GAP;
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    face.frame.rotation,
    HumanMaterialContact.NORMAL,
  );
  function raised(frame: IAutoMovieRigidTransform): IAutoMovieRigidTransform {
    return {
      position: AutoMovieEngineVector3.addScaled(frame.position, normal, lift),
      rotation: frame.rotation,
    };
  }

  const entryDigits: IAutoMovieMotionHumanPosture["joints"] = HumanGrip.fingers(
    entry.pose,
    hand,
  );
  const flat: IAutoMovieMotionHumanPosture["joints"] = HumanHand.shape(
    hand,
    "flat",
  );
  const pinch: readonly AutoMovieHumanoidBone[] = [
    ...HumanGrip.bones(hand, "Thumb"),
    ...HumanGrip.bones(hand, "Index"),
  ];
  const pocket: readonly AutoMovieHumanoidBone[] = [
    ...HumanGrip.bones(hand, "Ring"),
    ...HumanGrip.bones(hand, "Little"),
  ];
  const firstDigits: IAutoMovieMotionHumanPosture["joints"] = { ...flat };
  const finalDigits: IAutoMovieMotionHumanPosture["joints"] = { ...flat };
  for (const bone of pinch) firstDigits[bone] = grip.joints[bone]!;
  for (const bone of pocket) finalDigits[bone] = grip.joints[bone]!;
  const bothDigits: IAutoMovieMotionHumanPosture["joints"] = {
    ...flat,
    ...grip.joints,
  };
  const phases: IKey[] = [{ at: 0, wrist: home, joints: entryDigits }];

  function reach(
    wrist: IAutoMovieRigidTransform,
    joints: IKey["joints"],
  ): number {
    const last: IKey = phases[phases.length - 1]!;
    const distance: number = AutoMovieEngineVector3.distance(
      last.wrist.position,
      wrist.position,
    );
    const at: number = last.at + HumanPrehension.nominal(distance, 2 * lift);
    phases.push({ at, wrist, joints });
    return at;
  }

  reach(raised(first), flat);
  reach(first, flat);
  const selectedClosed: number = reach(first, firstDigits);
  reach(raised(first), firstDigits);
  reach(raised(second), firstDigits);
  reach(second, firstDigits);
  const retainedClosed: number = reach(second, bothDigits);
  reach(raised(second), bothDigits);
  reach(raised(destination), bothDigits);
  const settled: number = reach(destination, bothDigits);
  const released: number = settled + putDown.OPEN;
  phases.push({ at: released, wrist: destination, joints: finalDigits });
  const duration: number = reach(raised(destination), finalDigits);
  const limb: AutoMovieHumanLimb = hand === "left" ? "leftArm" : "rightArm";
  const reference: IAutoMovieHumanLimbReference = HumanLimbFit.reference(
    entry.pose,
    limb,
  );
  const bend: IAutoMovieVector3 = AutoMovieMotionHumanBend.hang(
    body,
    entry.posture,
    hand,
  );
  const base: IAutoMovieMotionHumanPosture = { ...entry.posture };
  if (base.digits !== undefined) {
    base.digits = { ...base.digits };
    for (const name of Object.keys(base.digits) as AutoMovieHumanDigit[])
      if (name.startsWith(hand)) delete base.digits[name];
  }
  const supports: IAutoMovieMotionHumanContactWindow[] = entry.supports
    .filter(
      (support: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        support.part === "leftFoot" || support.part === "rightFoot",
    )
    .map(
      (
        support: IAutoMovieMotionHumanEntryState.ISupport,
      ): IAutoMovieMotionHumanContactWindow => ({
        part: support.part,
        kind: "plant",
        from: 0,
        to: 1,
        support: support.support,
      }),
    );

  const posture: IAutoMovieMotionHumanActionPlan["posture"] = (
    seconds: number,
  ): IAutoMovieMotionHumanPosture => {
    const t: number = Math.min(duration, Math.max(0, seconds));
    const right: number = Math.max(
      1,
      phases.findIndex((key: IKey): boolean => key.at >= t),
    );
    const a: IKey = phases[right - 1]!;
    const b: IKey = phases[right]!;
    const share: number = AutoMovieEngineMotionSampling.minimumJerkShare(
      (t - a.at) / (b.at - a.at),
    );
    const withDigits: IAutoMovieMotionHumanPosture = mixHumanPosture(
      { ...base, joints: { ...base.joints, ...a.joints } },
      { ...base, joints: { ...base.joints, ...b.joints } },
      share,
    );
    return {
      ...withDigits,
      limbs: {
        ...withDigits.limbs,
        [limb]: {
          point: AutoMovieEngineVector3.lerp(
            a.wrist.position,
            b.wrist.position,
            share,
          ),
          rotation: AutoMovieEngineQuaternion.slerp(
            a.wrist.rotation,
            b.wrist.rotation,
            share,
          ),
          bend,
          reference,
        },
      },
    };
  };

  return {
    duration,
    events: [
      { name: "selectedGrip", share: selectedClosed / duration },
      { name: "retainedGrip", share: retainedClosed / duration },
      { name: "settled", share: settled / duration },
      { name: "release", share: released / duration },
    ],
    contacts: [
      ...supports,
      {
        part: wristName,
        kind: "grip",
        from: selectedClosed / duration,
        to: settled / duration,
        support: {
          kind: "prop",
          subject: chosen.id,
          point: stage.selected.grip,
        },
      },
      {
        part: wristName,
        kind: "grip",
        from: retainedClosed / duration,
        to: 1,
        support: {
          kind: "prop",
          subject: keeper.id,
          point: stage.retained.grip,
        },
      },
    ],
    holds: [
      {
        side: hand,
        prop: keeper.id,
        from: retainedClosed / duration,
        fingers: finalDigits,
      },
    ],
    // The hand places the prop against its real surface before releasing it.
    // An unseated mount retains that displayed offset throughout the handoff.
    mounts: [
      {
        prop: chosen.id,
        onto: stage.table.prop,
        point: stage.table.face,
        from: settled / duration,
      },
    ],
    posture,
    verifyDisplayed: (sample, span): void => {
      if (
        span !== undefined &&
        (span.entryTime > start + selectedClosed || span.end < start + released)
      )
        throw refusal(
          "clock",
          "keep both closed grips, settlement and selective release in the played span",
        );
      // Each item's rigid offset in the wrist from the instant its grip closes.
      function offset(object: ILoose, time: number): IAutoMovieRigidTransform {
        return HumanPropFrame.relative(
          HumanPropFrame.bone(sample(start + time).get(wristName)!),
          object.frame,
        );
      }
      const firstOffset: IAutoMovieRigidTransform = offset(
        chosen,
        selectedClosed,
      );
      const secondOffset: IAutoMovieRigidTransform = offset(
        keeper,
        retainedClosed,
      );
      const landed: IAutoMovieRigidTransform = HumanPropFrame.compose(
        HumanPropFrame.bone(sample(start + settled).get(wristName)!),
        firstOffset,
      );
      const landedCentre: IAutoMovieVector3 = HumanMaterialContact.local(
        face,
        HumanPropFrame.compose(landed, chosen.shape.transform).position,
      );
      if (
        !supported(chosen.shape, landed, face) ||
        Math.hypot(landedCentre.x - mark.x, landedCentre.z - mark.z) > GAP
      )
        throw refusal(
          "selected.release",
          "fit the displayed set-down to the named tabletop mark",
        );
      for (let i: number = 1; i < phases.length; ++i) {
        const a: number = phases[i - 1]!.at;
        const b: number = phases[i]!.at;
        const count: number = Math.ceil(
          (b - a) / HumanPerformanceContacts.STEP,
        );
        for (let j: number = 0; j <= count; ++j) {
          const t: number = j === count ? b : a + ((b - a) * j) / count;
          const bones: ReturnType<typeof sample> = sample(start + t);
          const wrist: IAutoMovieRigidTransform = HumanPropFrame.bone(
            bones.get(wristName)!,
          );
          const primary: IAutoMovieRigidTransform =
            t < selectedClosed
              ? chosen.frame
              : t <= settled
                ? HumanPropFrame.compose(wrist, firstOffset)
                : landed;
          const secondary: IAutoMovieRigidTransform =
            t < retainedClosed
              ? keeper.frame
              : HumanPropFrame.compose(wrist, secondOffset);
          const actual: prepareSelectiveSetDownGrip.IMeasure =
            prepareSelectiveSetDownGrip.measure(body, hand, bones);
          if (
            !actual.clear(chosen.shape, primary) ||
            !actual.clear(keeper.shape, secondary) ||
            tableShapes.some(
              (shape: IAutoMoviePhysicalShape): boolean =>
                !actual.clear(shape, tableFrame),
            ) ||
            separation(primary, chosen.shape, secondary, keeper.shape) <= GAP
          )
            throw refusal(
              "clearance",
              "keep the displayed hand and both objects clear of unowned material",
            );
          if (
            t >= selectedClosed &&
            t <= settled &&
            !actual.selected(chosen.shape, primary)
          )
            throw refusal(
              "selected.grip",
              "keep opposed displayed thumb and index contacts until settlement",
            );
          if (t >= retainedClosed && !actual.retained(keeper.shape, secondary))
            throw refusal(
              "retained.grip",
              "keep the displayed palm, ring and little finger on the retained item",
            );
          if (
            planeGap(primary, chosen.shape, face) < -GAP ||
            planeGap(secondary, keeper.shape, face) < -GAP ||
            (t >= settled && planeGap(secondary, keeper.shape, face) <= GAP)
          )
            throw refusal(
              "table",
              "keep the retained item clear while the selected item takes support",
            );
        }
      }
    },
  };
}

interface ILoose {
  id: string;
  shape: prepareSelectiveSetDownGrip.IBox;
  frame: IAutoMovieRigidTransform;
}

interface IKey {
  at: number;
  wrist: IAutoMovieRigidTransform;
  joints: IAutoMovieMotionHumanPosture["joints"];
}

const GAP: number = prepareSelectiveSetDownGrip.CONTACT;

function item(
  context: IAutoMovieMotionHumanActionContext,
  requested: IAutoMovieMotionHumanSelectiveSetDown.IItem,
): ILoose {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(requested.prop);
  const shape: prepareSelectiveSetDownGrip.IBox | undefined =
    reader.prop.shapes?.length === 1 && reader.prop.shapes[0]?.kind === "box"
      ? reader.prop.shapes[0]
      : undefined;
  if (
    shape === undefined ||
    reader.prop.fixed === true ||
    reader.prop.mounted !== undefined ||
    reader.prop.worn !== undefined ||
    reader.prop.motion !== undefined ||
    articulated(reader.prop) ||
    reader.holderAt?.(context.start) !== undefined ||
    reader.mountAt?.(context.start) !== undefined ||
    !reader.prop.affordances?.some(
      (affordance: IAutoMovieAffordance): boolean =>
        affordance.id === requested.grip &&
        affordance.kind === "handle" &&
        affordance.grip === "precision",
    )
  )
    throw refusal(
      requested.prop,
      "supply one loose rigid box with a named precision grip",
    );
  return { id: requested.prop, shape, frame: reader.frame(context.start) };
}

function articulated(prop: IAutoMovieMotionHumanProp): boolean {
  return (
    prop.hasArticulations ??
    (prop.articulate !== undefined || prop.articulateSite !== undefined)
  );
}

function separation(
  a: IAutoMovieRigidTransform,
  shapeA: prepareSelectiveSetDownGrip.IBox,
  b: IAutoMovieRigidTransform,
  shapeB: prepareSelectiveSetDownGrip.IBox,
): number {
  return AutoMovieEnginePhysics.physicalShapePairDistance(a, shapeA, b, shapeB);
}

function planeGap(
  frame: IAutoMovieRigidTransform,
  shape: prepareSelectiveSetDownGrip.IBox,
  face: HumanMaterialContact.IFace,
): number {
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    face.frame.rotation,
    HumanMaterialContact.NORMAL,
  );
  return (
    AutoMovieEnginePhysics.physicalShapeSpan(frame, shape, normal)[0] -
    AutoMovieEngineVector3.dot(face.frame.position, normal)
  );
}

function supported(
  shape: prepareSelectiveSetDownGrip.IBox,
  frame: IAutoMovieRigidTransform,
  face: HumanMaterialContact.IFace,
): boolean {
  const box: IAutoMovieRigidTransform = HumanPropFrame.compose(
    frame,
    shape.transform,
  );
  const points: IAutoMovieVector3[] = [];
  for (const x of [-shape.halfExtents.x, shape.halfExtents.x])
    for (const y of [-shape.halfExtents.y, shape.halfExtents.y])
      for (const z of [-shape.halfExtents.z, shape.halfExtents.z])
        points.push(
          HumanPropFrame.compose(box, {
            position: { x, y, z },
            rotation: AutoMovieEngineQuaternion.identity(),
          }).position,
        );
  if (planeGap(frame, shape, face) < -GAP) return false;
  return (
    points.filter((point: IAutoMovieVector3): boolean => {
      const hit: ReturnType<typeof HumanMaterialContact.point> =
        HumanMaterialContact.point(face, point);
      return hit !== undefined && Math.abs(hit.clearance) <= GAP;
    }).length >= 4
  );
}

function placingWrist(
  selected: ILoose,
  grip: prepareSelectiveSetDownGrip.IGrip,
  retained: prepareSelectiveSetDownGrip.IBox,
  face: HumanMaterialContact.IFace,
  mark: IAutoMovieVector3,
  initial: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform | undefined {
  const starting: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const pitches: IAutoMovieQuaternion[] = [
    starting,
    ...[90, -90, 180].map(
      (degrees: number): IAutoMovieQuaternion =>
        AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, degrees),
    ),
    ...[90, -90].map(
      (degrees: number): IAutoMovieQuaternion =>
        AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 0, z: 1 }, degrees),
    ),
  ];
  let best: IAutoMovieRigidTransform | undefined;
  let turn: number = Infinity;
  for (const pitch of pitches)
    for (const yaw of [0, 90, 180, 270]) {
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        face.frame.rotation,
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.fromAxisAngle(
            HumanMaterialContact.NORMAL,
            yaw,
          ),
          pitch,
        ),
      );
      const centred: IAutoMovieRigidTransform = HumanPropFrame.parent(
        {
          position: HumanMaterialContact.world(face, mark),
          rotation,
        },
        selected.shape.transform,
      );
      const frame: IAutoMovieRigidTransform = {
        ...centred,
        position: AutoMovieEngineVector3.addScaled(
          centred.position,
          AutoMovieEngineQuaternion.rotateVector(
            face.frame.rotation,
            HumanMaterialContact.NORMAL,
          ),
          -planeGap(centred, selected.shape, face),
        ),
      };
      const wrist: IAutoMovieRigidTransform = HumanPropFrame.parent(
        frame,
        grip.selected,
      );
      const angle: number = AutoMovieEngineQuaternion.angle(
        initial.rotation,
        wrist.rotation,
      );
      if (
        angle < turn &&
        supported(selected.shape, frame, face) &&
        planeGap(HumanPropFrame.compose(wrist, grip.retained), retained, face) >
          GAP
      ) {
        turn = angle;
        best = wrist;
      }
    }
  return best;
}

function refusal(axis: string, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: `selectiveSetDown.${axis}`,
    value: "unadmitted",
    reason,
    fix: "adjust the loose item geometry, the working hand's reach or the named tabletop mark",
  });
}
