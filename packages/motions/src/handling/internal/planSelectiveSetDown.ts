import {
  AutoMovieEngineMath,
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
  IAutoMovieHumanEffectorPointLimit,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanColliders,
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

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { courseArmGoal } from "../../compose/internal/courseArmGoal";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPerformanceContacts } from "../../perform/internal/HumanPerformanceContacts";
import { HumanPropFrame } from "../../perform/internal/HumanPropFrame";
import { HumanHand } from "../../posture/internal/HumanHand";
import { HumanLimbFit } from "../../posture/internal/HumanLimbFit";
import { HumanMaterialContact } from "../../posture/internal/HumanMaterialContact";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanShapeBlend } from "../../posture/internal/prepareHumanShapeBlend";
import { HumanGrip } from "./HumanGrip";
import { HumanPrehension } from "./HumanPrehension";
import { HumanPreshape } from "./HumanPreshape";
import { pickUpLift } from "./pickUpLift";
import { prepareSelectiveSetDownGrip } from "./prepareSelectiveSetDownGrip";
import { putDown } from "./putDown";

/*
 * Plan one hand's selective set-down: pinch the selected item, close the palm
 * on the retained item, land the selected item flush on the table mark and
 * open only the pinch. Each grip is a reach to grasp and the placement a
 * loaded transport, each laid as the arm planner's own course with the table
 * an obstacle of every goal; the grips and the landing are taken only where
 * the course's still problem holds the hand. Both items keep their own rigid
 * offsets in the wrist, carried by their own grip windows, and the displayed
 * hand and items are checked against every unowned solid along the played
 * legs.
 */
export function planSelectiveSetDown(
  context: IAutoMovieMotionHumanActionContext,
  stage: IAutoMovieMotionHumanSelectiveSetDown.IStage,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, start } = context;
  // The load phase between contact and lift-off (Johansson and Westling 1984).
  const loading: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "grip.load",
  }).value;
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
  // The idle middle finger stays tucked throughout, clear of the table the
  // pinch works over (`prepareSelectiveSetDownGrip`).
  const tucked: readonly AutoMovieHumanoidBone[] = HumanGrip.bones(
    hand,
    "Middle",
  );
  for (const bone of [...pinch, ...tucked])
    firstDigits[bone] = grip.joints[bone]!;
  // The ring and little fingers tuck while the pinch works alone, as a
  // precision grip keeps them (`prepareSelectiveSetDownGrip`).
  for (const bone of pocket) firstDigits[bone] = grip.tucked[bone]!;
  for (const bone of [...pocket, ...tucked])
    finalDigits[bone] = grip.joints[bone]!;
  const bothDigits: IAutoMovieMotionHumanPosture["joints"] = {
    ...flat,
    ...grip.joints,
  };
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

  // The table is an obstacle every goal of the hand keeps clear of
  // (`clearExternal`), its solids as it stands, so the arm's fit at each
  // instant and its planned course both keep the hand and arm off it.
  const tableExternals: readonly IAutoMovieMotionHumanColliders.IExternal[] =
    tableShapes.map(
      (
        shape: IAutoMoviePhysicalShape,
      ): IAutoMovieMotionHumanColliders.IExternal => ({
        subject: stage.table.prop,
        part: shape.id,
        pose: tableFrame,
        shapes: [shape],
        rigid: true,
      }),
    );
  // The hand holds its items rigidly, so every goal binds the hand's whole
  // frame, not its point alone: the pinch's centre is the contact it turns
  // about, and that centre, the palm grip's and the wrist joint, three points
  // apart, are hard limits within the contact tolerance of where the goal puts
  // them (`IAutoMovieHumanLimbGoal.limits`), as a carried handle's are.
  const pinchCentre: IAutoMovieVector3 = HumanPropFrame.compose(
    grip.selected,
    chosen.shape.transform,
  ).position;
  const limits: readonly IAutoMovieHumanEffectorPointLimit[] = [
    pinchCentre,
    HumanPropFrame.compose(grip.retained, keeper.shape.transform).position,
    { x: 0, y: 0, z: 0 },
  ].map(
    (contact: IAutoMovieVector3): IAutoMovieHumanEffectorPointLimit => ({
      contact,
      bound: GAP,
    }),
  );
  function goal(wrist: IAutoMovieRigidTransform): IAutoMovieHumanLimbGoal {
    return {
      point: wrist.position,
      rotation: wrist.rotation,
      contact: pinchCentre,
      limits,
      bend,
      reference,
      clearExternal: tableExternals,
    };
  }
  function fingered(
    posture: IAutoMovieMotionHumanPosture,
    joints: IAutoMovieMotionHumanPosture["joints"],
  ): IAutoMovieMotionHumanPosture {
    return { ...posture, joints: { ...posture.joints, ...joints } };
  }

  // A box's faces are interchangeable under the turns that map it onto
  // itself, so each grip may take its item under any of them whose grip axis
  // (the box's own x, across the pinch or out of the palm) lies along the
  // table, not on the face the item rests on, nearest the wrist's turn before
  // it first: the discrete values the planner chooses among
  // (`IAutoMovieHumanLimbGoal.IAxis.IValues`).
  function ways(
    item: ILoose,
    offset: IAutoMovieRigidTransform,
    from: IAutoMovieQuaternion,
    admits: (candidate: IWay) => boolean,
  ): IWay[] {
    const box: IAutoMovieQuaternion = HumanPropFrame.compose(
      item.frame,
      item.shape.transform,
    ).rotation;
    const upright: number = Math.max(
      ...AXES.map((axis: IAxisEntry): number =>
        Math.abs(
          AutoMovieEngineVector3.dot(
            AutoMovieEngineQuaternion.rotateVector(box, axis.unit),
            normal,
          ),
        ),
      ),
    );
    return turnsOnto(item.shape)
      .map((turn: IAutoMovieRigidTransform): IWay => {
        const turned: IAutoMovieRigidTransform = HumanPropFrame.compose(
          offset,
          turn,
        );
        return {
          offset: turned,
          wrist: HumanPropFrame.parent(item.frame, turned),
        };
      })
      .filter(
        (candidate: IWay): boolean =>
          Math.abs(
            AutoMovieEngineVector3.dot(
              AutoMovieEngineQuaternion.rotateVector(
                HumanPropFrame.compose(
                  HumanPropFrame.compose(candidate.wrist, offset),
                  item.shape.transform,
                ).rotation,
                AXES[0]!.unit,
              ),
              normal,
            ),
          ) < upright && admits(candidate),
      )
      .sort(
        (a: IWay, b: IWay): number =>
          AutoMovieEngineQuaternion.angle(from, a.wrist.rotation) -
          AutoMovieEngineQuaternion.angle(from, b.wrist.rotation),
      );
  }
  const pinches: IWay[] = ways(
    chosen,
    grip.selected,
    home.rotation,
    (): boolean => true,
  );
  if (pinches.length === 0)
    throw refusal(
      "selected.grip",
      "rest the selected item on a face that leaves two opposed faces for the pinch",
    );

  // The continuous turns the planner chooses within, each read by its one
  // admission of the course: the pinch's spin about its own axis through the
  // item's centre, which keeps both pads on their faces, and the landing's
  // heading about the table's normal, which keeps the item flush on its mark
  // and every height, the retained item's too, as it is. Each is a whole turn
  // either way, its ends one turn, told apart to the turn that moves the
  // item's farthest point from the wrist by the contact tolerance.
  function spun(
    shape: prepareSelectiveSetDownGrip.IBox,
    degrees: number,
  ): IAutoMovieRigidTransform {
    return HumanPropFrame.compose(
      HumanPropFrame.compose(shape.transform, {
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieEngineQuaternion.fromAxisAngle(
          AXES[0]!.unit,
          degrees,
        ),
      }),
      HumanPropFrame.relative(shape.transform, {
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieEngineQuaternion.identity(),
      }),
    );
  }
  const far: number =
    AutoMovieEngineVector3.length(
      HumanPropFrame.compose(grip.selected, chosen.shape.transform).position,
    ) + AutoMovieEngineVector3.length(chosen.shape.halfExtents);
  const turn: IAutoMovieHumanLimbGoal.IAxis.IRange = {
    from: 0,
    to: 180,
    resolution: ((GAP / far) * 180) / Math.PI,
    unit: "deg",
    symmetric: true,
    periodic: true,
  };
  function indices(
    list: readonly IWay[],
  ): IAutoMovieHumanLimbGoal.IAxis.IValues {
    return {
      values: list.map((_: IWay, i: number): number => i),
      unit: "turn",
    };
  }

  // The pinch at a choice: its turn and spin.
  function pinchAt(choice: IChoice): IAutoMovieRigidTransform {
    return HumanPropFrame.compose(
      pinches[choice.pinch]!.offset,
      spun(chosen.shape, choice.spin),
    );
  }
  // The palm grip's turns for a pinch: those that keep the pinched item clear
  // of the table as the palm closes on the retained one, and the retained one
  // clear of it as the pinched one lands, nearest the pinch's turn first; none
  // refuses. The landing's heading turns about the table's normal, so it moves
  // neither item's height: the pinch and the palm grip alone decide both.
  const palmOffset: IAutoMovieRigidTransform = grip.retained;
  const palmed: Map<string, IWay[]> = new Map();
  function palms(choice: IChoice): IWay[] {
    const key: string = `${choice.pinch}/${choice.spin}`;
    let found: IWay[] | undefined = palmed.get(key);
    if (found === undefined) {
      const offset: IAutoMovieRigidTransform = pinchAt(choice);
      found = ways(
        keeper,
        palmOffset,
        HumanPropFrame.parent(chosen.frame, offset).rotation,
        (candidate: IWay): boolean =>
          planeGap(
            HumanPropFrame.compose(candidate.wrist, offset),
            chosen.shape,
            face!,
          ) > GAP &&
          planeGap(
            HumanPropFrame.compose(
              landing(offset, candidate.wrist, 0, candidate.offset),
              candidate.offset,
            ),
            keeper.shape,
            face!,
          ) > GAP,
      );
      if (found.length === 0)
        throw refusal(
          "retained.grip",
          "the first item must remain above the table when the second grip closes, and the second when the first lands",
        );
      palmed.set(key, found);
    }
    return found;
  }

  // The wrist that lands the selected item: of its faces as the second grip
  // holds it, those the pads leave free (not its pinched x faces), each swung
  // by the least turn flat onto the table (`AutoMovieEngineMath.rotationBetween`),
  // the least of those turns first; the first whose landing keeps the
  // retained item (`kept`, its frame in the hand) clear of the table, else
  // the least. Turned by the heading about the face's normal, which moves no
  // height, and centred on the mark. At the second grip the retained item is
  // the hand's lowest, so the least turn alone would set it on the table.
  const downward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(normal, -1);
  function landing(
    offset: IAutoMovieRigidTransform,
    holding: IAutoMovieRigidTransform,
    degrees: number,
    kept?: IAutoMovieRigidTransform,
  ): IAutoMovieRigidTransform {
    const box: IAutoMovieRigidTransform = HumanPropFrame.compose(
      HumanPropFrame.compose(holding, offset),
      chosen.shape.transform,
    );
    const faces: { axis: IAutoMovieVector3; extent: number }[] = AXES.filter(
      (candidate: IAxisEntry): boolean => candidate.extent !== "x",
    )
      .map((candidate: IAxisEntry) => ({
        axis: AutoMovieEngineQuaternion.rotateVector(
          box.rotation,
          candidate.unit,
        ),
        extent: chosen.shape.halfExtents[candidate.extent],
      }))
      .sort(
        (a, b): number =>
          AutoMovieEngineVector3.dot(b.axis, downward) -
          AutoMovieEngineVector3.dot(a.axis, downward),
      );
    function wrist(laid: {
      axis: IAutoMovieVector3;
      extent: number;
    }): IAutoMovieRigidTransform {
      const placed: IAutoMovieRigidTransform = HumanPropFrame.parent(
        {
          position: AutoMovieEngineVector3.addScaled(
            HumanMaterialContact.world(tabletop, mark),
            normal,
            laid.extent,
          ),
          rotation: AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.fromAxisAngle(normal, degrees),
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineMath.rotationBetween(laid.axis, downward),
              box.rotation,
            ),
          ),
        },
        chosen.shape.transform,
      );
      return HumanPropFrame.parent(placed, offset);
    }
    if (kept !== undefined)
      for (const laid of faces) {
        const at: IAutoMovieRigidTransform = wrist(laid);
        if (
          planeGap(HumanPropFrame.compose(at, kept), keeper.shape, face!) > GAP
        )
          return at;
      }
    return wrist(faces[0]!);
  }
  const tabletop: HumanMaterialContact.IFace = face;

  // The keys at a choice of the turns: the pinch, the palm grip and the
  // landing; the planner's choices so far (`choose`), the preferred values
  // before it has chosen.
  function keysAt(choice: IChoice): IKeys {
    const offset: IAutoMovieRigidTransform = pinchAt(choice);
    const palm: IWay = palms(choice)[choice.palm]!;
    return {
      first: HumanPropFrame.parent(chosen.frame, offset),
      second: palm.wrist,
      destination: landing(offset, palm.wrist, choice.heading, palm.offset),
    };
  }
  // Every palm grip offered keeps the retained item clear of the table at the
  // landing (`palms`), the preferred one too.
  const choice: IChoice = { pinch: 0, spin: 0, palm: 0, heading: 0 };
  const preferred: IKeys = keysAt(choice);
  const second: IAutoMovieRigidTransform = preferred.second;

  // A mark past the arm's reach takes the body too, as a pick up's lift does
  // (`pickUpLift.raise`): the trunk inclines toward the landing wrist by the
  // bend law's stoop, read at the preferred landing; none reaches past it.
  const raise: pickUpLift.IRaise | null = pickUpLift.raise(
    context,
    hand,
    preferred.destination.position,
    0,
    null,
    base,
  );
  if (raise === null)
    throw refusal(
      "selected.release",
      "bring the selected item down flush on the named mark within the arm's and trunk's reach",
    );
  const lowered: ReturnType<typeof pickUpLift.prepare> = pickUpLift.prepare(
    body,
    raise,
    (): IAutoMovieMotionHumanPosture => base,
  );

  // The hand's legs, as a pick up's (`planPickUpGrasp`): each grip is a reach
  // to grasp (`HumanPrehension.transport`), the hand coming in the last
  // stretch along the approach into the face, and its digits closing on the
  // item as the transport ends (`HumanPrehension.shape`); the closed grip
  // holds over the load phase (`loading`) and lifts the item clear of the
  // table. The first reach comes in from the peak aperture's setback with the
  // open pre-shape (`HumanPreshape`), the second, loaded, from the lift's
  // height with the pinch held, and the placement is a loaded transport onto
  // the landing along the same approach. Each leg reads its keys at the turns
  // the planner chose; its time is the preferred keys' travel's.
  const legs: ILeg[] = [];
  function leg(
    seconds: number,
    wrist: ILeg["wrist"],
    joints: ILeg["joints"],
  ): number {
    const from: number = legs.length === 0 ? 0 : legs[legs.length - 1]!.to;
    legs.push({ from, to: from + seconds, wrist, joints });
    return from + seconds;
  }
  const down: IAutoMovieVector3 = AutoMovieEngineVector3.scale(normal, -1);
  function transport(
    from: (keys: IKeys) => IAutoMovieRigidTransform,
    to: (keys: IKeys) => IAutoMovieRigidTransform,
    setback: number,
    seconds: number,
  ): ILeg["wrist"] {
    return (elapsed: number, keys: IKeys): IAutoMovieRigidTransform => {
      const start: IAutoMovieRigidTransform = from(keys);
      const end: IAutoMovieRigidTransform = to(keys);
      const planned: ReturnType<typeof HumanPrehension.transport> =
        HumanPrehension.transport(
          start.position,
          end.position,
          down,
          setback,
          { from: start.rotation, to: end.rotation },
          seconds,
        );
      return {
        position: planned.wrist(elapsed),
        rotation: planned.turn(elapsed),
      };
    };
  }
  // A lift straight off a key along the face's normal to the lift's height.
  function straight(
    from: (keys: IKeys) => IAutoMovieRigidTransform,
    seconds: number,
  ): ILeg["wrist"] {
    return (elapsed: number, keys: IKeys): IAutoMovieRigidTransform => {
      const at: IAutoMovieRigidTransform = from(keys);
      return {
        position: AutoMovieEngineVector3.addScaled(
          at.position,
          normal,
          lift *
            AutoMovieEngineMotionSampling.minimumJerkShare(elapsed / seconds),
        ),
        rotation: at.rotation,
      };
    };
  }
  function still(at: (keys: IKeys) => IAutoMovieRigidTransform): ILeg["wrist"] {
    return (_elapsed: number, keys: IKeys): IAutoMovieRigidTransform =>
      at(keys);
  }
  function held(
    joints: IAutoMovieMotionHumanPosture["joints"],
  ): ILeg["joints"] {
    return (): IAutoMovieMotionHumanPosture["joints"] => joints;
  }
  const atFirst = (keys: IKeys): IAutoMovieRigidTransform => keys.first;
  const atSecond = (keys: IKeys): IAutoMovieRigidTransform => keys.second;
  const atDestination = (keys: IKeys): IAutoMovieRigidTransform =>
    keys.destination;
  const overFirst = (keys: IKeys): IAutoMovieRigidTransform =>
    raised(keys.first);
  const overSecond = (keys: IKeys): IAutoMovieRigidTransform =>
    raised(keys.second);
  const width: number = 2 * chosen.shape.halfExtents.x;
  const peak: number = HumanPrehension.peak(context.random("peak"));
  const rise: number = HumanPrehension.nominal(lift, 0);

  const reaching: number = HumanPrehension.duration(
    context.skill,
    context.random("reach"),
    AutoMovieEngineVector3.distance(home.position, preferred.first.position),
    width,
  );
  const pinching: ReturnType<typeof HumanPrehension.prepareShape> =
    HumanPrehension.prepareShape(
      {
        entry: entryDigits,
        open: HumanPreshape.open(body, hand, firstDigits, width).joints,
        closed: firstDigits,
      },
      peak,
    );
  const selectedClosed: number = leg(
    reaching,
    transport(
      (): IAutoMovieRigidTransform => home,
      atFirst,
      HumanPrehension.aperture(width),
      reaching,
    ),
    (elapsed: number): IAutoMovieMotionHumanPosture["joints"] =>
      pinching(elapsed / reaching),
  );
  leg(loading, still(atFirst), held(firstDigits));
  const pinchLifted: number = leg(
    rise,
    straight(atFirst, rise),
    held(firstDigits),
  );

  const carrying: number = HumanPrehension.carry(
    AutoMovieEngineVector3.distance(
      raised(preferred.first).position,
      second.position,
    ),
  );
  const receiving: IAutoMovieMotionHumanPosture["joints"] = HumanPreshape.open(
    body,
    hand,
    bothDigits,
    2 * keeper.shape.halfExtents.x,
  ).joints;
  const palming: ReturnType<typeof HumanPrehension.prepareShape> =
    HumanPrehension.prepareShape(
      {
        entry: firstDigits,
        // The pinch held, the ulnar fingers opened to the peak aperture for
        // the retained item (`HumanPreshape`).
        open: {
          ...firstDigits,
          ...Object.fromEntries(
            pocket.map(
              (
                bone: AutoMovieHumanoidBone,
              ): [AutoMovieHumanoidBone, readonly [number, number, number]] => [
                bone,
                receiving[bone]!,
              ],
            ),
          ),
        },
        closed: bothDigits,
      },
      peak,
    );
  const retainedClosed: number = leg(
    carrying,
    transport(overFirst, atSecond, lift, carrying),
    (elapsed: number): IAutoMovieMotionHumanPosture["joints"] =>
      palming(elapsed / carrying),
  );
  leg(loading, still(atSecond), held(bothDigits));
  const leaving: number = leg(rise, straight(atSecond, rise), held(bothDigits));

  const placing: number = HumanPrehension.carry(
    AutoMovieEngineVector3.distance(
      raised(second).position,
      preferred.destination.position,
    ),
  );
  const settled: number = leg(
    placing,
    transport(overSecond, atDestination, lift, placing),
    held(bothDigits),
  );
  const opening: ReturnType<typeof prepareHumanShapeBlend> =
    prepareHumanShapeBlend(bothDigits, finalDigits);
  const released: number = leg(
    putDown.OPEN,
    still(atDestination),
    (elapsed: number): IAutoMovieMotionHumanPosture["joints"] =>
      opening(
        AutoMovieEngineMotionSampling.minimumJerkShare(elapsed / putDown.OPEN),
      ),
  );
  const duration: number = leg(
    rise,
    straight(atDestination, rise),
    held(finalDigits),
  );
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

  // The hand's goal at a second for a choice of the turns. On each course the
  // goal carries the family of goals the planner chooses that course's turns
  // within (`IAutoMovieHumanLimbGoal.family`): the pinch's turn and spin, the
  // palm grip's turn for the pinch chosen, and the landing's heading; the
  // turns chosen before it as chosen. Each family names its own course, until
  // the plan-level choice reads the three as one.
  // The leg a second falls in; the last leg holds past its end.
  function legAt(t: number): ILeg {
    for (const candidate of legs) if (t <= candidate.to) return candidate;
    return legs[legs.length - 1]!;
  }
  function aimedAt(t: number, at: IChoice): IAutoMovieHumanLimbGoal {
    const current: ILeg = legAt(t);
    return goal(current.wrist(t - current.from, keysAt(at)));
  }
  function aimed(t: number): IAutoMovieHumanLimbGoal {
    const nominal: IAutoMovieHumanLimbGoal = aimedAt(t, choice);
    if (t <= pinchLifted)
      return {
        ...nominal,
        family: {
          key: `selectiveSetDown/${stage.id}/pinch`,
          axes: [indices(pinches), turn],
          choose: (values: readonly number[]): void => {
            choice.pinch = values[0]!;
            choice.spin = values[1]!;
          },
          at: (values: readonly number[]): IAutoMovieHumanLimbGoal =>
            aimedAt(t, {
              ...choice,
              pinch: values[0]!,
              spin: values[1]!,
              palm: 0,
            }),
        },
      };
    if (t <= leaving)
      return {
        ...nominal,
        family: {
          key: `selectiveSetDown/${stage.id}/palm`,
          axes: [indices(palms(choice))],
          choose: (values: readonly number[]): void => {
            choice.palm = values[0]!;
          },
          at: (values: readonly number[]): IAutoMovieHumanLimbGoal =>
            aimedAt(t, { ...choice, palm: values[0]! }),
        },
      };
    return {
      ...nominal,
      family: {
        key: `selectiveSetDown/${stage.id}/landing`,
        axes: [turn],
        choose: (values: readonly number[]): void => {
          choice.heading = values[0]!;
        },
        at: (values: readonly number[]): IAutoMovieHumanLimbGoal =>
          aimedAt(t, { ...choice, heading: values[0]! }),
      },
    };
  }
  // The trunk's inclination comes in on a minimum-jerk share while the hand
  // carries both items over to the mark and stays to the end, where the next
  // action takes the body over.
  const posture: IAutoMovieMotionHumanActionPlan["posture"] = (
    seconds: number,
  ): IAutoMovieMotionHumanPosture => {
    const t: number = Math.min(duration, Math.max(0, seconds));
    const current: ILeg = legAt(t);
    const shown: IAutoMovieMotionHumanPosture = fingered(
      lowered(
        1,
        AutoMovieEngineMotionSampling.minimumJerkShare(
          Math.min(1, Math.max(0, (t - leaving) / (settled - leaving))),
        ),
      ),
      current.joints(t - current.from),
    );
    return { ...shown, limbs: { ...shown.limbs, [limb]: aimed(t) } };
  };
  const plan: IAutoMovieMotionHumanActionPlan = {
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
      for (const { from: a, to: b } of legs) {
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
              "keep the displayed palm and ring finger on the retained item",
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
  // Each transport is the arm planner's own admitted course, as a pick up's
  // reach is (`courseArmGoal`): the reach from the arm as entered onto the
  // pinch, the loaded transport from over the pinch onto the palm grip, and
  // the one from over the palm grip onto the landing, each leaving from the
  // arm the one before left, so the hand's turn between two keys is planned
  // within the arm's range; each grip's load and lift, and the release and the
  // lift off the landing, follow the goal on the branch and swivel the instant
  // before chose.
  return courseArmGoal({
    context,
    plan,
    side: hand,
    span: {
      start: 0,
      ready: selectedClosed,
      relax: pinchLifted,
      end: pinchLifted,
    },
    transports: [
      {
        start: pinchLifted,
        ready: retainedClosed,
        relax: leaving,
        end: leaving,
      },
      { start: leaving, ready: settled, relax: duration, end: duration },
    ],
    after: "angles",
  });
}

interface ILoose {
  id: string;
  shape: prepareSelectiveSetDownGrip.IBox;
  frame: IAutoMovieRigidTransform;
}

/*
 * One leg of the hand's plan: its seconds since the plan's start, and the
 * wrist and the hand's digits at a second since the leg's start.
 */
interface ILeg {
  from: number;
  to: number;
  wrist: (elapsed: number, keys: IKeys) => IAutoMovieRigidTransform;
  joints: (elapsed: number) => IAutoMovieMotionHumanPosture["joints"];
}

const GAP: number = prepareSelectiveSetDownGrip.CONTACT;

/* One way to take an item: its offset in the wrist, and the wrist it asks. */
interface IWay {
  offset: IAutoMovieRigidTransform;
  wrist: IAutoMovieRigidTransform;
}

/*
 * The turns of an item about its box's centre that map the box onto itself,
 * in the item's frame: of the 24 turns of a cube, those that take each axis
 * to one of equal half extent. Identity comes first.
 */
function turnsOnto(
  shape: prepareSelectiveSetDownGrip.IBox,
): IAutoMovieRigidTransform[] {
  const extents: readonly number[] = [
    shape.halfExtents.x,
    shape.halfExtents.y,
    shape.halfExtents.z,
  ];
  const back: IAutoMovieRigidTransform = HumanPropFrame.relative(
    shape.transform,
    {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
  );
  const out: IAutoMovieRigidTransform[] = [];
  for (const pitch of CUBE_PITCHES)
    for (const yaw of [0, 90, 180, 270]) {
      const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, yaw),
        pitch,
      );
      const image: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        turn,
        shape.halfExtents,
      );
      const mapped: readonly number[] = [image.x, image.y, image.z].map(
        Math.abs,
      );
      if (
        mapped.every(
          (value: number, axis: number): boolean =>
            Math.abs(value - extents[axis]!) <= EXTENT,
        )
      )
        out.push(
          HumanPropFrame.compose(
            HumanPropFrame.compose(shape.transform, {
              position: { x: 0, y: 0, z: 0 },
              rotation: turn,
            }),
            back,
          ),
        );
    }
  return out;
}

/* The six turns that put each face of a cube up, with the four headings. */
const CUBE_PITCHES: readonly IAutoMovieQuaternion[] = [
  AutoMovieEngineQuaternion.identity(),
  ...[90, -90, 180].map(
    (degrees: number): IAutoMovieQuaternion =>
      AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, degrees),
  ),
  ...[90, -90].map(
    (degrees: number): IAutoMovieQuaternion =>
      AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 0, z: 1 }, degrees),
  ),
];

/* Half extents closer than this, metres, count as equal under a turn. */
const EXTENT: number = 1e-9;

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

/*
 * The six directions of a box's faces in its own frame, each with the half
 * extent it lies at.
 */
const AXES: readonly IAxisEntry[] = [
  { unit: { x: 1, y: 0, z: 0 }, extent: "x" },
  { unit: { x: -1, y: 0, z: 0 }, extent: "x" },
  { unit: { x: 0, y: 1, z: 0 }, extent: "y" },
  { unit: { x: 0, y: -1, z: 0 }, extent: "y" },
  { unit: { x: 0, y: 0, z: 1 }, extent: "z" },
  { unit: { x: 0, y: 0, z: -1 }, extent: "z" },
];

/* One face direction of a box (`AXES`). */
interface IAxisEntry {
  unit: IAutoMovieVector3;
  extent: "x" | "y" | "z";
}

/* The turns of a plan the planner chooses: by family, its discrete and continuous axes. */
interface IChoice {
  pinch: number;
  spin: number;
  palm: number;
  heading: number;
}

/* The hand's keys: the pinch, the palm grip and the landing wrists. */
interface IKeys {
  first: IAutoMovieRigidTransform;
  second: IAutoMovieRigidTransform;
  destination: IAutoMovieRigidTransform;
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
