import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanTypeText,
  IAutoMovieMotionHumanVariation,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { easeHumanArms } from "../../everyday/internal/easeHumanArms";
import { prepareTypeTextPresses } from "../../internal/device-touch/prepareTypeTextPresses";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_BONES_SHOULDERS } from "../../internal/body-kinematics/HUMAN_BONES_SHOULDERS";
import { HumanHand } from "../../posture/internal/HumanHand";
import { HumanHandShape } from "../../internal/hand-kinematics/presets/HumanHandShape";
import { prepareHumanFramePoint } from "../../internal/reference-frames/prepareHumanFramePoint";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareHumanJointTrack } from "../../internal/prepared-tracks/prepareHumanJointTrack";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { prepareHumanPlan } from "../../internal/action-preparation/prepareHumanPlan";
import { humanArmTrajectoryGrid } from "../../internal/arm-trajectory/humanArmTrajectoryGrid";
import { prepareHumanArmChainContinued } from "../../internal/arm-trajectory/prepareHumanArmChainContinued";
import { prepareHumanArmTargetSurfaceGoal } from "./prepareHumanArmTargetSurfaceGoal";
import { typeTextTiming } from "./typeTextTiming";

/*
 * Typing a text on a keyboard from the posture the performer is in (seated at a
 * desk, or standing at a counter), pressing each key with an index fingertip.
 * The keyboard is the scene's prop: its `homeRow` contact places the keys, its
 * `keys` field must span the letter rows, and the typist faces it from its `+Z`
 * side (`AutoMovieArchetypeKeyboard.create`).
 *
 * Each key press is a goal: the index fingertip of the hand on that key's side
 * comes down onto the key's centre by the key's travel and lifts again, while
 * the other hand's fingertip hovers over its home key. Only the index
 * fingertips are contact surfaces of the body, so this is two-finger typing;
 * touch typing with every finger waits on fingertip surfaces for the other
 * fingers. The keys lie on the standard 19.05 mm pitch with the usual row
 * stagger (ISO/IEC 9995; rows offset by a quarter and three quarters of a key),
 * a QWERTY layout, the space bar two rows below the home row pressed by the
 * right hand where it lies under that hand's home key, the bar being wide
 * enough to strike anywhere; a key the layout lacks is refused.
 *
 * Time between presses comes from typing skill: skilled typists strike about
 * every 0.15 to 0.2 s and novices far slower (Salthouse 1986, Psychol Bull
 * 99:303). Everyday typists, two-finger and touch alike, type 34 to 79 words a
 * minute (Feit, Weir and Oulasvirta 2016, CHI '16, How We Type), five
 * characters a word, so the interval runs from 60 / (34 x 5) s, about 0.35 s,
 * for a novice to 60 / (79 x 5) s, about 0.15 s, for an elite on the `speed`
 * axis, with the cross-task timing variability of `HumanSkill.jitter`. Each
 * press takes the first 40 % of its interval to reach the key, moving from 15
 * mm above it, and the rest to lift; the key travels 4 mm (inside the 1.5 to 6
 * mm of ergonomic keyboard standards). The keyboard should sit near elbow
 * height with the elbows near 90 degrees (ANSI/HFES 100-2007): one whose home
 * row lies more than 0.15 m from the elbows' height, the shoulder joints' mean
 * height less the upper arm, or whose home keys lie beyond 0.95 of each arm's
 * reach from its shoulder is refused (both provisional). When the press after a
 * key on the same hand comes sooner than a whole interval, the reach and the
 * lift share that gap instead, so the fingertip moves on from the key it lifts
 * off. The body holds the posture it is entered in: each planted foot stays on
 * its floor and a seated body on its seat. No action cuts a typing. Events
 * `press1` to `pressN`, one per key.
 */
export namespace HumanTypingPassage {
  /*
   * The keyboard a prop declares, where it stands at the action's start: its
   * `homeRow` contact's place, and the heading that faces it from its `+Z`
   * side, where `AutoMovieArchetypeKeyboard.create` puts the typist.
   * Parameter context: The action's context.
   * Parameter subject: The keyboard's prop subject.
   * Returns: The home row's middle and the typist's heading.
   * When the prop declares no `homeRow` or `keys`, or
   * its key field is narrower than the letter rows.
   */
  export function board(
    context: Pick<IAutoMovieMotionHumanActionContext, BoardContext>,
    subject: string,
  ): IAutoMovieMotionHumanTypeText.IBoard {
    return placeBoard(context.prop(subject), subject, context.offset);
  }

  /*
   * Key pitch, metres (ISO/IEC 9995).
   */
  export const PITCH: number = 0.01905;

  function placeBoard(
    read: IAutoMovieMotionHumanPropReader,
    subject: string,
    offset: number,
  ): IAutoMovieMotionHumanTypeText.IBoard {
    const affordances: readonly IAutoMovieAffordance[] =
      read.prop.affordances ?? [];
    function declared(id: string): IAutoMovieAffordance {
      const found: IAutoMovieAffordance | undefined = affordances.find(
        (a: IAutoMovieAffordance): boolean => a.id === id,
      );
      if (found === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "keyboard",
          value: subject,
          feasible: {
            kind: "alternatives",
            values: affordances.map((a: IAutoMovieAffordance): string => a.id),
          },
          reason: `${subject} declares no ${id}`,
          fix: `give the keyboard a ${id} contact, as AutoMovieArchetypeKeyboard.create does`,
        });
      return found;
    }
    const found: IAutoMovieAffordance = declared("homeRow");
    const keys: IAutoMovieAffordance = declared("keys");
    if ((keys.width ?? 0) < WIDTH)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "keyboard",
        value: keys.width ?? null,
        feasible: { kind: "range", minimum: WIDTH, maximum: null, unit: "m" },
        reason: `${subject}'s key field is ${(keys.width ?? 0).toFixed(3)} m wide, narrower than the ${WIDTH.toFixed(3)} m its letter rows span`,
        fix: "type on a keyboard whose key field spans the letter rows",
      });
    const frame: IAutoMovieRigidTransform = read.frame(offset);
    const away: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      frame.rotation,
      {
        x: 0,
        y: 0,
        z: -1,
      },
    );
    return {
      at: AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(
          frame.rotation,
          found.frame.translation,
        ),
      ),
      yaw: (Math.atan2(away.x, away.z) * 180) / Math.PI,
    };
  }

  /*
   * The width the letter rows span, metres: the top row's ten keys, staggered a
   * quarter key left of the home row's middle, kept symmetric about it.
   */
  export const WIDTH: number = 2 * 5.25 * 0.01905;

  /*
   * Key travel, metres (provisional).
   */
  export const TRAVEL: number = 0.004;

  /*
   * Hover height above a key between presses, metres (provisional).
   */
  export const HOVER: number = 0.015;

  /*
   * The QWERTY letter rows from the top, each with its stagger in keys.
   */
  export const ROWS: readonly IROWSItem[] = [
    { keys: "qwertyuiop", stagger: -0.25 },
    { keys: "asdfghjkl", stagger: 0 },
    { keys: "zxcvbnm", stagger: 0.5 },
  ];

  /*
   * A key's centre in the keyboard's frame, metres: `x` toward the user's left,
   * `z` away from the user, the home row's middle at the origin.
   * Parameter key: A letter or a space.
   * Returns: The centre and the hand that presses it.
   * When the layout has no such key.
   */
  export function key(key: string): IAutoMovieMotionHumanTypeText.IKeyResult {
    const k: string = key.toLowerCase();
    if (k === " ")
      return { at: { x: -1.5 * PITCH, y: 0, z: -2 * PITCH }, side: "right" };
    for (let row: number = 0; row < ROWS.length; row++) {
      const col: number = ROWS[row]!.keys.indexOf(k);
      if (col < 0) continue;

      // The home row's ten keys, `a` to `;`, centre between columns 4 and 5.
      const x: number = -((col + ROWS[row]!.stagger - 4.5) * PITCH);
      return {
        at: { x, y: 0, z: (1 - row) * PITCH },
        side: x > 0 ? "left" : "right",
      };
    }
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "text",
      value: key,
      reason: `The keyboard has no key "${key}"; it types letters and spaces`,
      fix: "type letters and spaces only",
    });
  }

  /**
   * Fit the selected hands to the keyboard and prepare their keystrokes.
   *
   * An overlay writes the selected arm and digit joints in the limb track
   * stage. A typing base carries the entry's planted feet and seat.
   *
   * @param context The typing's entry and variation streams.
   * @param props The keyboard, text, pause, hands and placement.
   * @returns The measured duration and prepared part.
   * @throws {AutoMovieMotionHumanRefusal} When the text, pause or keyboard
   *   cannot be admitted.
   */
  export function prepare(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IPrepareTyping,
  ): IAutoMovieMotionHumanHand.IPreparedTyping {
    const body: IAutoMovieMotionHumanBody = context.body;
    const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
    const { text }: IAutoMovieMotionHumanHand.IPrepareTyping = props;
    const only: AutoMovieHumanSide | undefined =
      props.hands === "both" ? undefined : props.hands;
    const sides: readonly AutoMovieHumanSide[] =
      only === undefined ? ["left", "right"] : [only];
    const read: IAutoMovieMotionHumanPropReader = context.prop(props.keyboard);
    const keyboard: IAutoMovieMotionHumanTypeText.IBoard = placeBoard(
      read,
      props.keyboard,
      context.offset,
    );
    if (text.length === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "text",
        value: text,
        reason: "Typing needs a text",
        fix: "give a text of at least one letter",
      });
    const keys: IAutoMovieMotionHumanTypeText.IKeyResult[] = [...text].map(
      (letter: string): IAutoMovieMotionHumanTypeText.IKeyResult => {
        const keyAt: IAutoMovieMotionHumanTypeText.IKeyResult = key(letter);
        return only === undefined ? keyAt : { ...keyAt, side: only };
      },
    );
    const hold: IAutoMovieMotionHumanPosture = context.entry.posture;
    const frame: IAutoMovieMotionHumanFrame = {
      origin: keyboard.at,
      yaw: keyboard.yaw,
    };

    // Fit: the home row near elbow height and within the arms' reach of the
    // shoulders, both read on the entry pose's own shoulder joints.
    const bones: IAutoMovieResolvedBones = preparePoseBones(
      body,
      HUMAN_BONES_SHOULDERS,
    )(context.entry.pose);
    const framePoint: ReturnType<typeof prepareHumanFramePoint> =
      prepareHumanFramePoint(frame);
    const shoulders: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
      left: bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition,
      right: bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
    };
    const elbow: number =
      (only === undefined
        ? (shoulders.left.y + shoulders.right.y) / 2
        : shoulders[only].y) - m.upperArm;
    if (Math.abs(keyboard.at.y - elbow) > HEIGHT)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "keyboard",
        value: keyboard.at.y,
        feasible: {
          kind: "range",
          minimum: elbow - HEIGHT,
          maximum: elbow + HEIGHT,
          unit: "m",
        },
        reason: `the keyboard stands ${(keyboard.at.y - elbow).toFixed(3)} m from the elbows' height; place it within ${HEIGHT} m of ${elbow.toFixed(3)} m`,
        fix: `place the keyboard within ${HEIGHT} m of the elbows' height`,
      });
    const home: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
      left: key("f").at,
      right: key("j").at,
    };
    if (
      sides.some(
        (side: AutoMovieHumanSide): boolean =>
          AutoMovieEngineVector3.distance(
            framePoint(home[side]),
            shoulders[side],
          ) >
          REACH * (m.upperArm + m.forearm + m.hand),
      )
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "keyboard",
        value: null,
        reason: `the keyboard is beyond the arms' reach`,
        fix: "place the keyboard nearer, or approach it first",
      });

    prepareKeyboardClearance(
      read,
      framePoint,
      keys,
      sides.map((side: AutoMovieHumanSide): IAutoMovieVector3 => home[side]),
    )(context.offset);

    const { duration: end, events, interval, times, use } = typeTextTiming(
      { ...context, params: props },
      keys.length,
    );

    // Where each fingertip is at a time: on its current key, travelling
    // between keys in the hover plane, or pressing.
    const tips: ReturnType<typeof prepareTypeTextPresses> =
      prepareTypeTextPresses(keys, times, interval, home, frame, HOVER, TRAVEL);

    // Each forearm approaches its home key from its shoulder. Align the
    // fingers with that approach so the wrist stays behind the index tip.
    function handRotation(side: AutoMovieHumanSide): IAutoMovieQuaternion {
      const rotate: ReturnType<typeof HumanHand.prepareRotation> =
        HumanHand.prepareRotation(side);
      const homePoint: IAutoMovieVector3 = framePoint(home[side]);
      const approach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        homePoint,
        shoulders[side],
      );
      const planar: IAutoMovieVector3 =
        approach.x === 0 && approach.z === 0
          ? prepareHumanFramePoint({
              origin: { x: 0, y: 0, z: 0 },
              yaw: keyboard.yaw,
            })({ x: 0, y: 0, z: 1 })
          : AutoMovieEngineVector3.normalize({ ...approach, y: 0 });
      const fingers: IAutoMovieVector3 = { ...planar, y: FINGER_SLOPE };
      return rotate({ fingers, palm: { x: 0, y: -1, z: 0 } });
    }
    const fingers: IAutoMovieMotionHumanPosture["joints"] = {
      ...(only === "right" ? {} : HumanHandShape("left", "point")),
      ...(only === "left" ? {} : HumanHandShape("right", "point")),
    };
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...hold.joints,
      ...fingers,
    };

    function prepareHand(
      side: AutoMovieHumanSide,
    ): (t: number) => IAutoMovieHumanLimbGoal {
      const bend: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareHang(
        body,
        side,
        OUT,
      )(hold);
      const rotation: IAutoMovieQuaternion = handRotation(side);
      const goal: ReturnType<typeof prepareHumanArmTargetSurfaceGoal> =
        prepareHumanArmTargetSurfaceGoal(body, side, "indexTip", "point");
      const tip: (t: number) => IAutoMovieVector3 = tips[side];
      return (t: number): IAutoMovieHumanLimbGoal =>
        goal({ point: tip(t), rotation: { ...rotation }, bend: { ...bend } });
    }
    const left: ReturnType<typeof prepareHand> | undefined =
      only === "right" ? undefined : prepareHand("left");
    const right: ReturnType<typeof prepareHand> | undefined =
      only === "left" ? undefined : prepareHand("right");

    // Each fingertip's goal at a second is fitted along the typing's trajectory,
    // each second continuing the swivel the trajectory chose before it, so an
    // elbow does not change its side between two key presses. Every press
    // instant is an instant of that trajectory, so its full key travel is
    // reached rather than blended away between two frames.
    const typing: (t: number) => IAutoMovieMotionHumanPosture =
      prepareHumanArmChainContinued(
        body,
        end,
        (t: number): IAutoMovieMotionHumanPosture => {
          const at: number = Math.min(end, Math.max(0, t));
          return {
            ...hold,
            joints: { ...joints },
            limbs: {
              ...hold.limbs,
              ...(left === undefined ? {} : { leftArm: left(at) }),
              ...(right === undefined ? {} : { rightArm: right(at) }),
            },
          };
        },
        sides,
        undefined,
        times,
      );
    // A hand entered off the keyboard (farther than the audit's skin from
    // where the typing's trajectory lays it at the start) settles onto its home
    // key over the lead before the first press: its arm and digits eased from
    // the entered ones onto the trajectory by an IK weight rising from nothing
    // (`easeHumanArms`), instead of snapping there in the entry's cut.
    const lead: number = times[0] ?? 0;
    const settling: easeHumanArms.ISettling =
      lead > 0
        ? easeHumanArms.prepareSettling(body)(typing(0), context.entry.pose)
        : { sides: {}, joints: {} };
    const settles: boolean =
      settling.sides.left === true || settling.sides.right === true;
    const eased: ReturnType<typeof easeHumanArms.prepareEased> | undefined =
      settles
        ? easeHumanArms.prepareEased(
            body,
            easeHumanArms.on(settling),
            (bone: AutoMovieHumanoidBone) => settling.joints[bone],
            (): undefined => undefined,
          )
        : undefined;
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    function posture(t: number): IAutoMovieMotionHumanPosture {
      const at: IAutoMovieMotionHumanPosture = typing(t);
      if (eased === undefined || t >= lead) return at;
      return eased(at, share(Math.max(0, t) / lead));
    }
    const variations: readonly IAutoMovieMotionHumanVariation.IUse[] = [use];
    if (props.placement === "overlay")
      return {
        end,
        part: prepareHumanPart({
          events,
          variations,
          tracks: prepareTypingJointTracks(
            posture,
            end,
            times,
            sides,
            Object.keys(fingers) as AutoMovieHumanoidBone[],
          ),
        }),
      };

    const contacts: IAutoMovieMotionHumanPreparedContact[] = [];
    for (const side of ["left", "right"] as const)
      if (context.entry.feet[side].planted)
        contacts.push({
          part: `${side}Foot`,
          kind: "plant",
          start: 0,
          end: 1,
          support: HumanSupportFrame.contact(context, `${side}Foot`),
        });
    if (context.entry.base.kind === "seated")
      contacts.push({
        part: "seat",
        kind: "seat",
        start: 0,
        end: 1,
        support: HumanSupportFrame.contact(context, "seat"),
      });
    return {
      end,
      part: prepareHumanPlan({ end, events, variations, contacts, posture }),
    };
  }

  /*
   * The farthest a home key may lie from its shoulder, as a share of the arm
   * and hand's length (provisional: short of a fully straight arm).
   */
  const REACH: number = 0.95;

  /*
   * How far the home row may lie above or below the elbows' height, metres
   * (provisional).
   */
  const HEIGHT: number = 0.15;

  /*
   * Vertical drop per horizontal metre along the typing fingers (provisional).
   */
  const FINGER_SLOPE: number = -0.5;

  /*
   * How far out a typing elbow hangs, as `AutoMovieMotionHumanBend.hang`'s
   * share (provisional).
   */
  const OUT: number = 0.1;
}

/**
 * Key the fitted arm and digit joints at display spacing and press instants.
 *
 * The replace tracks run in the same stage as the entry's limb joints.
 * Composition lists them after the base, so each selected joint keeps its
 * fitted keystrokes.
 */
function prepareTypingJointTracks(
  posture: (t: number) => IAutoMovieMotionHumanPosture,
  end: number,
  presses: number[],
  sides: readonly AutoMovieHumanSide[],
  fingers: readonly AutoMovieHumanoidBone[],
): IAutoMovieMotionHumanPreparedJoint[] {
  const keys: readonly ITypingJointKey[] = humanArmTrajectoryGrid({
    start: 0,
    ready: presses[0]!,
    relax: end,
    end,
    knots: presses,
  }).map(
    (time: number): ITypingJointKey => ({ time, joints: posture(time).joints }),
  );
  const bones: readonly AutoMovieHumanoidBone[] = [
    ...sides.flatMap(
      (side: AutoMovieHumanSide): AutoMovieHumanoidBone[] => [
        `${side}UpperArm`,
        `${side}LowerArm`,
        `${side}Hand`,
      ],
    ),
    ...fingers,
  ];
  return bones.map(
    (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint =>
      prepareHumanJointTrack({
        start: 0,
        end,
        bone,
        blend: "replace",
        angles: keys.map(
          ({
            time,
            joints,
          }: ITypingJointKey): AutoMovieEngineMotionKeyCurve.IVectorKey => {
            const [x, y, z]: readonly [number, number, number] = joints[bone]!;
            return { type: "pass", time, value: { x, y, z } };
          },
        ),
      }),
  );
}

/** The fitted joints at one typing second. */
interface ITypingJointKey {
  time: number;
  joints: IAutoMovieMotionHumanPosture["joints"];
}

/*
 * Prepare a keyboard's keys, which refuse at a time the covers that cross the
 * fingertips' path over them.
 */
function prepareKeyboardClearance(
  read: IAutoMovieMotionHumanPropReader,
  framePoint: ReturnType<typeof prepareHumanFramePoint>,
  keys: readonly IAutoMovieMotionHumanTypeText.IKeyResult[],
  home: readonly IAutoMovieVector3[],
): (t: number) => void {
  // A moving cover can obstruct a stroke. The fixed deck is the intended
  // bearing surface and the modeled key travel goes below its face.
  const driven: readonly string[] = (read.prop.affordances ?? [])
    .flatMap((affordance: IAutoMovieAffordance): string[] =>
      affordance.kind === "hinge" ? (affordance.parts ?? []) : [],
    )
    .filter(
      (value: string, at: number, list: readonly string[]): boolean =>
        list.indexOf(value) === at,
    );
  if (driven.length === 0) return (): void => {};
  const planned: IKeyboardStroke[] = keys.map(
    (key: (typeof keys)[number]): IKeyboardStroke => ({
      from: framePoint({ ...key.at, y: HumanTypingPassage.HOVER }),
      to: framePoint({ ...key.at, y: -HumanTypingPassage.TRAVEL }),
    }),
  );
  const { prop } = read;
  return (t: number): void => {
    const snapshot: IAutoMovieMotionHumanPropReader.ISnapshot | undefined =
      read.snapshot?.(t);
    function articulated(): Pick<typeof prop, "shapes"> {
      if (prop.poseAt === undefined && prop.articulate === undefined)
        return prop;
      const state: NonNullable<
        ReturnType<NonNullable<IAutoMovieMotionHumanPropReader["state"]>>
      > = read.state?.(t) ?? {};
      return prop.poseAt?.(t, state) ?? prop.articulate?.(state) ?? prop;
    }
    const shapes: readonly IAutoMoviePhysicalShape[] =
      (snapshot?.posed ?? articulated()).shapes ?? [];
    const covers: IAutoMoviePhysicalShape[] = shapes.filter(
      (shape: IAutoMoviePhysicalShape): boolean => driven.includes(shape.id),
    );
    if (covers.length === 0) return;

    // The fingertips hover over their home keys while the covers are read.
    const resting: IAutoMovieVector3[] = home.map(
      (position: IAutoMovieVector3): IAutoMovieVector3 =>
        framePoint({ ...position, y: HumanTypingPassage.HOVER }),
    );
    const propFrame: IAutoMovieRigidTransform =
      snapshot?.frame ?? read.frame(t);
    const roundoff: number = 1e-9;
    for (const shape of covers) {
      const distance: AutoMovieEnginePhysics.ISegmentDistance =
        AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape)(
          propFrame,
        );
      if (
        resting.some(
          (point: IAutoMovieVector3): boolean =>
            distance(point, point) < -roundoff,
        ) ||
        planned.some(
          (stroke: IKeyboardStroke): boolean =>
            distance(stroke.from, stroke.to) < -roundoff,
        )
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "keyboard",
          value: read.prop.subject,
          reason: `${shape.id} crosses the fingertip path over ${read.prop.subject}'s keys`,
          fix: "open the cover clear of the keys before typing",
        });
    }
  };
}

interface IKeyboardStroke {
  from: IAutoMovieVector3;
  to: IAutoMovieVector3;
}

/*
 * The record of `IROWSItem`'s site.
 */
type IROWSItem = { keys: string; stagger: number };

/*
 * The alternatives of `BoardContext`'s site.
 */
type BoardContext = "prop" | "offset";
