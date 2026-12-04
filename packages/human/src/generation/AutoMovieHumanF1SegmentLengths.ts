import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1Placing,
  IAutoMovieHumanF1SegmentLengths,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { AutoMovieHumanF1Placement } from "./AutoMovieHumanF1Placement";
import { AutoMovieHumanF1Placing } from "./AutoMovieHumanF1Placing";
import { AutoMovieHumanF1TrunkLength } from "./AutoMovieHumanF1TrunkLength";
import { AutoMovieHumanSegmentFrame } from "./AutoMovieHumanSegmentFrame";
import { AutoMovieHumanSegmentScaling } from "./AutoMovieHumanSegmentScaling";
import { AutoMovieHumanF1SegmentLengthsData } from "../internal/calibration/AutoMovieHumanF1SegmentLengthsData";

/**
 * f1's segment lengths as working fields (#3172) and the chain they make: each length moves the joint at its segment's far end, so the
 * joint centres, the relative frames and every datum stored past it follow (`AutoMovieHumanSegmentScaling`). The law is the limb law's
 * (`test/src/reference-conics/FamilyConicLimbLaw.ts`, `chainWith`, `extremityFrames`), proved on f1 in step 2 of #3151.
 *
 * Every length is a joint-centre distance of the bind skeleton in millimetres, a rigid quantity of the segment that no posture changes.
 * f1's values are read from her chain (`AutoMovieHumanF1Placing.CHAIN`, the reference rig's bind joints re-based), never stored here, so
 * `reference()` is f1 exactly and `chain(reference())` is the stored chain itself. A published landmark length differs from its joint
 * centre length by the landmark-to-centre offsets (de Leva 1996, `docs/anatomy/skeleton.md`): ANSUR II acromion-radiale is the upper arm
 * from the acromion to radiale, ISO 7250-1 6.3.1 hand length is stylion to dactylion III, ISO 8559-1 5.5.5 foot length is pternion to the
 * longest toe's tip; their conversion is a separate input adapter, not this law.
 */
export namespace AutoMovieHumanF1SegmentLengths {
  /**
   * f1's own lengths, read from her chain and datums.
   *
   * @evidence contracts/development/implementation.md#principled-implementation Each length is the norm or projection of the stored offset its definition names.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One reading per field.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No length is a stored literal; an absent joint is refused.
   * @evidence contracts/development/implementation.md#efficient-algorithms Constant work over the chain.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure reading coordinates no shared work.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns one plain record.
   */
  export function reference(): IAutoMovieHumanF1SegmentLengths.IFields {
    const { hand, foot } = axes();
    const phalanges: Record<string, IAutoMovieHumanF1SegmentLengths.IBones> =
      Object.fromEntries(
        AutoMovieHumanF1SegmentLengthsData.FINGERS.map(
          (digit: string): [string, IAutoMovieHumanF1SegmentLengths.IBones] => {
            const [a, b] =
              digit === "thumb"
                ? ["thumb.proximal", "thumb.distal"]
                : [digit + ".middle", digit + ".distal"];
            return [
              digit,
              [
                AutoMovieHumanF1SegmentLengthsData.norm(
                  AutoMovieHumanF1SegmentLengthsData.joint(a!).offset,
                ),
                AutoMovieHumanF1SegmentLengthsData.norm(
                  AutoMovieHumanF1SegmentLengthsData.joint(b!).offset,
                ),
                AutoMovieHumanF1SegmentLengthsData.norm(
                  AutoMovieHumanF1Placing.POINTS[digit + "End"]!.local,
                ),
              ],
            ];
          },
        ),
      );
    return {
      upperArm: AutoMovieHumanF1SegmentLengthsData.norm(
        AutoMovieHumanF1SegmentLengthsData.joint("forearm").offset,
      ),
      forearm: AutoMovieHumanF1SegmentLengthsData.norm(
        AutoMovieHumanF1SegmentLengthsData.joint("hand").offset,
      ),
      thigh: AutoMovieHumanF1SegmentLengthsData.norm(
        AutoMovieHumanF1SegmentLengthsData.joint("tibia").offset,
      ),
      shank: AutoMovieHumanF1SegmentLengthsData.norm(
        AutoMovieHumanF1SegmentLengthsData.joint("foot").offset,
      ),
      pelvisToThorax: AutoMovieHumanF1SegmentLengthsData.norm(
        AutoMovieHumanF1SegmentLengthsData.joint("thorax").offset,
      ),
      thoraxToHead: AutoMovieHumanF1SegmentLengthsData.norm(
        AutoMovieHumanF1SegmentLengthsData.joint("head").offset,
      ),
      headHeight: AutoMovieHumanF1Placing.POINTS["axisCrown"]!.local[1]!,
      handLength: AutoMovieHumanSegmentFrame.dot(
        AutoMovieHumanF1SegmentLengthsData.joint("middle.proximal").offset,
        hand[0],
      ),
      handBreadth: AutoMovieHumanSegmentFrame.dot(
        AutoMovieHumanSegmentFrame.sub(
          AutoMovieHumanF1SegmentLengthsData.joint("index.proximal").offset,
          AutoMovieHumanF1SegmentLengthsData.joint("pinky.proximal").offset,
        ),
        hand[1],
      ),
      footLength: AutoMovieHumanSegmentFrame.dot(
        AutoMovieHumanF1Placing.POINTS["footEnd"]!.local,
        foot[0],
      ),
      footBreadth: AutoMovieHumanSegmentFrame.dot(
        AutoMovieHumanSegmentFrame.sub(
          AutoMovieHumanF1SegmentLengthsData.joint("bigtoe.proximal").offset,
          AutoMovieHumanF1SegmentLengthsData.joint("littletoe.proximal").offset,
        ),
        foot[1],
      ),
      phalanges,
    };
  }

  /** f1's lengths, read once. */
  export const F1: IAutoMovieHumanF1SegmentLengths.IFields = reference();

  /**
   * The chain at a person's lengths: each long bone's far joint scaled by its length's ratio, the digits' and toes' first joints and the
   * datums stored in the hand and the foot scaled along and across them, each finger's later joints by its bones' ratios and each toe's
   * by the foot's length. The trunk's and the neck's lengths move suprasternale and the head along the trunk's path, and the thorax's
   * children below suprasternale follow the trunk's material map (`AutoMovieHumanF1TrunkLength`). The pelvis then stands the figure on
   * the floor (`stand`). f1's lengths return the stored chain itself.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The limb law's chain: a segment's length moves its far joint along the segment; the hand's and the foot's spread their children by along and across ratios.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One scale table handed to the shared chain edit.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Nonpositive lengths are refused by the edit; rotations are never touched.
   * @evidence contracts/development/implementation.md#efficient-algorithms Linear in the chain's length.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work An unchanged person borrows the stored chain.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns the stored chain or one edited array.
   */
  export function chain(
    fields: IAutoMovieHumanF1SegmentLengths.IFields,
    base: readonly IAutoMovieHumanSegmentJoint[] = AutoMovieHumanF1Placing.CHAIN,
  ): readonly IAutoMovieHumanSegmentJoint[] {
    const k = ratios(fields);
    const { hand, foot } = axes();
    const spreadHand: AutoMovieHumanSegmentScaling.IOffset = {
      type: "offset",
      transform: AutoMovieHumanSegmentScaling.spread(
        hand[0],
        hand[1],
        k.handLength,
        k.handBreadth,
      ),
    };
    const spreadFoot: AutoMovieHumanSegmentScaling.IOffset = {
      type: "offset",
      transform: AutoMovieHumanSegmentScaling.spread(
        foot[0],
        foot[1],
        k.footLength,
        k.footBreadth,
      ),
    };
    function uniform(ratio: number): AutoMovieHumanSegmentScaling.IUniform {
      return { type: "uniform", ratio };
    }
    // The upper arm moves the elbow along the arm path's run from its shoulder turn, not along the humerus (`elbow`).
    function upper(ratio: number, length: number): AutoMovieHumanSegmentScaling.IScale {
      return ratio === 1
        ? uniform(1)
        : {
            type: "offset",
            transform: (offset: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
              elbow(offset, length),
          };
    }
    // A trunk length moves its far origin along the trunk's path (`AutoMovieHumanF1TrunkLength.offset`).
    function trunk(
      segment: "thorax" | "head",
      ratio: number,
      length: number,
    ): AutoMovieHumanSegmentScaling.IScale {
      return ratio === 1
        ? uniform(1)
        : {
            type: "offset",
            transform: (offset: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
              AutoMovieHumanF1TrunkLength.offset(segment, offset, length),
          };
    }
    const scales: Map<string, AutoMovieHumanSegmentScaling.IScale> = new Map<string, AutoMovieHumanSegmentScaling.IScale>(
      [
        ["forearm", upper(k.upperArm, fields.upperArm)],
        ["hand", uniform(k.forearm)],
        ["tibia", uniform(k.thigh)],
        ["foot", uniform(k.shank)],
        ["thorax", trunk("thorax", k.pelvisToThorax, fields.pelvisToThorax)],
        ["head", trunk("head", k.thoraxToHead, fields.thoraxToHead)],
      ],
    );

    // A joint whose parent is the hand or the foot is spread with it, before any bone ratio of its own name (the limb law's order).
    for (const j of base) {
      const later: [string, number] | null = bone(j.name);
      const [digit, part] = j.name.split(".");
      if (j.parent === "hand") scales.set(j.name, spreadHand);
      else if (j.parent === "foot") scales.set(j.name, spreadFoot);
      else if (later !== null)
        scales.set(j.name, uniform(k.phalanges[later[0]]![later[1]]!));
      else if (digit !== undefined && TOES.includes(digit) && part === "distal")
        scales.set(j.name, uniform(k.footLength));
    }
    // The thorax's children below suprasternale ride the trunk's wall, not suprasternale (`AutoMovieHumanF1TrunkLength.carry`), and the
    // whole figure stands on the floor (`stand`).
    return stand(
      AutoMovieHumanF1TrunkLength.carry(
        AutoMovieHumanSegmentScaling.chain(base, scales),
      ),
    );
  }

  /**
   * The chain standing on the floor: its root, the pelvis, moved along the vertical so the ankle's centre keeps f1's height over the floor.
   * The pelvis's height is derived, not stored. Below the ankle the foot's joints and datums spread along and across its sole, never off
   * it, so the sole stays on the floor with the ankle; a longer or shorter leg moves the pelvis, not the feet. A chain whose ankle stands
   * at f1's height is returned as given.
   *
   * @param chain The person's chain after its segment lengths.
   * @returns The chain with its root at the person's height.
   */
  export function stand(
    chain: readonly IAutoMovieHumanSegmentJoint[],
  ): readonly IAutoMovieHumanSegmentJoint[] {
    if (chain === AutoMovieHumanF1Placing.CHAIN) return chain;
    const drop: number =
      ANKLE -
      AutoMovieHumanF1Placement.frame("foot", AutoMovieHumanF1Placement.frames(undefined, chain)).origin[1]!;
    if (drop === 0) return chain;
    return chain.map(
      (joint: IAutoMovieHumanSegmentJoint): IAutoMovieHumanSegmentJoint =>
        joint.parent === null
          ? {
              ...joint,
              offset: [
                joint.offset[0],
                joint.offset[1] + drop,
                joint.offset[2],
              ],
            }
          : joint,
    );
  }
  /**
   * A stored datum's local coordinates at a person's lengths: a datum of the hand or the foot spread with its segment, a digit's end by its
   * last bone's ratio (a toe's by the foot's length); every other datum as stored.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The limb law's `extremityFrames.local`, so paths ending in the hand, the foot and the digits follow their segments.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One branch per kind of segment.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts An unknown datum is refused.
   * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work The stored local is borrowed at ratio one.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns one point.
   */
  export function local(
    fields: IAutoMovieHumanF1SegmentLengths.IFields,
    name: string,
  ): AutoMovieVector3Tuple {
    const placed: IAutoMovieHumanF1Placing.IPlaced | undefined = AutoMovieHumanF1Placing.POINTS[name];
    if (placed === undefined) throw new Error("f1 has no datum " + name);
    const k = ratios(fields);
    const { hand, foot } = axes();
    if (placed.frame === "hand")
      return AutoMovieHumanSegmentScaling.spread(
        hand[0],
        hand[1],
        k.handLength,
        k.handBreadth,
      )(placed.local);
    if (placed.frame === "foot")
      return AutoMovieHumanSegmentScaling.spread(
        foot[0],
        foot[1],
        k.footLength,
        k.footBreadth,
      )(placed.local);
    // The crown follows the head's height along the trunk's path; the rest of the head is rigid (`AutoMovieHumanF1TrunkLength`).
    if (name === "axisCrown")
      return k.headHeight === 1
        ? placed.local
        : [placed.local[0], placed.local[1] * k.headHeight, placed.local[2]];
    const end: RegExpMatchArray | null = name.match(/^([a-z]+)End$/);
    if (end !== null && placed.frame.endsWith(".distal")) {
      const ratio: number = TOES.includes(end[1]!)
        ? k.footLength
        : (k.phalanges[end[1]!]?.[2] ?? 1);
      return ratio === 1
        ? placed.local
        : AutoMovieHumanSegmentFrame.scale(placed.local, ratio);
    }
    return placed.local;
  }

  /**
   * How much the foot's own spread stretches a direction that stands on it.
   *
   * A toe's sections are carried by the foot's spread, as its first joint is. MakeHuman's foot breadth target
   * (`feet/l-foot-scale-horiz-decr.target`) is one lateral scale of the foot with its toes: a linear field fits its 1143 displacements
   * within 0.0117 of their 0.084 rms, the rest being its fade above the ankle, and its length target fits within 2 %. Left at their own
   * size, toes 10 % closer together ran into each other.
   *
   * @param fields The person's lengths.
   * @param direction The unit direction, in the foot's frame.
   * @returns The stretched direction's length; exactly one at f1's lengths.
   */
  export function stretch(fields: IAutoMovieHumanF1SegmentLengths.IFields, direction: AutoMovieVector3Tuple): number {
    const k = ratios(fields);
    const [along, across]: IAxesResult["foot"] = axes().foot;
    return k.footLength === 1 && k.footBreadth === 1
      ? 1
      : Math.hypot(
          ...AutoMovieHumanSegmentScaling.spread(along, across, k.footLength, k.footBreadth)(direction),
        );
  }

  /**
   * The elbow's centre at a person's upper arm, in the humerus's frame: on the line from the arm path's shoulder turn (`armTurn`, a datum
   * the humerus carries) through f1's elbow, at the upper arm's length from the glenohumeral centre.
   *
   * The arm's skin root, the armscye, is levelled in the arm's caliper frame at station 42 of its path, inside the shoulder turn's
   * window, and the turn's angle is set by the run from `armTurn` to the elbow. `armTurn` stands 22 mm off the line from the
   * glenohumeral centre to the elbow, so an elbow moved along the humerus turned that run by 0.4 degrees at a tenth more length, the frame
   * at station 42 tilted with it, and the armscye's level solve refused the arm on its fold arc under the arm
   * (`docs/techniques/centres-and-paths.md`). Moved along the run, the turn keeps its angle, the root keeps its frame, and the upper
   * arm keeps its length exactly; the humerus turns by the same 0.4 degrees instead, a posture the bind's rest angle absorbs.
   *
   * @param offset f1's elbow offset in the humerus's frame, mm.
   * @param length The person's upper arm, glenohumeral centre to elbow centre, mm.
   * @returns The person's elbow offset.
   */
  export function elbow(
    offset: AutoMovieVector3Tuple,
    length: number,
  ): AutoMovieVector3Tuple {
    const run: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(
      offset,
      TURN,
    );
    const a: number = AutoMovieHumanSegmentFrame.dot(run, run);
    const b: number = 2 * AutoMovieHumanSegmentFrame.dot(TURN, run);
    const c: number = AutoMovieHumanSegmentFrame.dot(TURN, TURN) - length * length;
    const disc: number = b * b - 4 * a * c;
    if (disc < 0)
      throw new Error(
        "upper arm " + length + " mm cannot reach the shoulder turn's run",
      );
    return AutoMovieHumanSegmentFrame.add(
      TURN,
      AutoMovieHumanSegmentFrame.scale(run, (-b + Math.sqrt(disc)) / (2 * a)),
    );
  }

  /*
   * The arm path's shoulder turn in the humerus's frame on f1.
   */
  const TURN: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.toLocal(
    AutoMovieHumanF1Placement.frame("humerus"),
    AutoMovieHumanF1Placement.point("armTurn"),
  );

  /*
   * f1's ankle centre's height over the floor, mm: the foot's origin in the reference.
   */
  const ANKLE: number = AutoMovieHumanF1Placement.frame("foot").origin[1]!;

  /*
   * The toes, whose later joints follow the foot's length (no source gives a toe's bones).
   */
  const TOES: readonly string[] = [
    "bigtoe",
    "indextoe",
    "middletoe",
    "ringtoe",
    "littletoe",
  ];

  /*
   * The hand's and the foot's axes in their own frames: the hand along the wrist centre's line to the middle finger's first joint, across
   * from the fifth metacarpal head to the second, square to it; the foot along its path end square to the sole's normal
   * (`leg.fan.up`), across from the fifth toe's first joint to the first, square to both. The limb law's `extremityAxes`.
   */
  function axes(): IAxesResult {
    const handAlong: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
      AutoMovieHumanF1SegmentLengthsData.joint("middle.proximal").offset,
    );
    const handAcross: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.perpendicular(
      AutoMovieHumanSegmentFrame.sub(
        AutoMovieHumanF1SegmentLengthsData.joint("index.proximal").offset,
        AutoMovieHumanF1SegmentLengthsData.joint("pinky.proximal").offset,
      ),
      handAlong,
    );
    const up: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
      AutoMovieHumanF1Placing.DIRECTIONS["leg.fan.up"]!.local,
    );
    const footAlong: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.perpendicular(
      AutoMovieHumanF1Placing.POINTS["footEnd"]!.local,
      up,
    );
    const footAcross: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.perpendicular(
      AutoMovieHumanSegmentFrame.perpendicular(
        AutoMovieHumanSegmentFrame.sub(
          AutoMovieHumanF1SegmentLengthsData.joint("bigtoe.proximal").offset,
          AutoMovieHumanF1SegmentLengthsData.joint("littletoe.proximal").offset,
        ),
        up,
      ),
      footAlong,
    );
    return { hand: [handAlong, handAcross], foot: [footAlong, footAcross] };
  }

  /*
   * The digits' later joints: a finger's middle and distal, the thumb's proximal and distal, by bone index.
   */
  function bone(name: string): [string, number] | null {
    const [digit, part] = name.split(".");
    if (
      digit === undefined ||
      part === undefined ||
      !AutoMovieHumanF1SegmentLengthsData.FINGERS.includes(digit)
    )
      return null;
    if (digit === "thumb")
      return part === "proximal"
        ? [digit, 0]
        : part === "distal"
          ? [digit, 1]
          : null;
    return part === "middle"
      ? [digit, 0]
      : part === "distal"
        ? [digit, 1]
        : null;
  }

  /*
   * The ratios of a person's lengths to f1's; exactly one where they are equal.
   */
  function ratios(
    fields: IAutoMovieHumanF1SegmentLengths.IFields,
  ): Record<
    Exclude<keyof IAutoMovieHumanF1SegmentLengths.IFields, "phalanges">,
    number
  > & { phalanges: Record<string, IAutoMovieHumanF1SegmentLengths.IBones> } {
    function r(
      key: Exclude<keyof IAutoMovieHumanF1SegmentLengths.IFields, "phalanges">,
    ): number {
      return fields[key] / F1[key];
    }
    return {
      upperArm: r("upperArm"),
      forearm: r("forearm"),
      thigh: r("thigh"),
      shank: r("shank"),
      pelvisToThorax: r("pelvisToThorax"),
      thoraxToHead: r("thoraxToHead"),
      headHeight: r("headHeight"),
      handLength: r("handLength"),
      handBreadth: r("handBreadth"),
      footLength: r("footLength"),
      footBreadth: r("footBreadth"),
      phalanges: Object.fromEntries(
        AutoMovieHumanF1SegmentLengthsData.FINGERS.map(
          (digit: string): [string, IAutoMovieHumanF1SegmentLengths.IBones] => {
            const base: IAutoMovieHumanF1SegmentLengths.IBones =
              F1.phalanges[digit]!;
            const own: IAutoMovieHumanF1SegmentLengths.IBones =
              fields.phalanges[digit] ?? base;
            return [
              digit,
              [own[0] / base[0], own[1] / base[1], own[2] / base[2]],
            ];
          },
        ),
      ),
    };
  }

  interface IAxesResult {
    hand: [AutoMovieVector3Tuple, AutoMovieVector3Tuple];
    foot: [AutoMovieVector3Tuple, AutoMovieVector3Tuple];
  }
}
