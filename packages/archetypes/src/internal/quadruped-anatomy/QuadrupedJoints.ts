import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieArchetypeRecord } from "../../core/IAutoMovieArchetypeRecord";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { QuadrupedAttachments } from "../quadruped-equipment/QuadrupedAttachments";
import { QuadrupedBarrel } from "./QuadrupedBarrel";

/**
 * Admit the neutral quadruped bars and read their fixed body connections.
 *
 * Package-private: workspace specs import it from its source path, and the
 * packed export map does not publish it.
 */
export namespace QuadrupedJoints {
  /**
   * Read and admit the five joints of every neutral limb and its parent.
   *
   * The source bar's +Y runs from its upper to its lower endpoint. A capsule's
   * height is its cylindrical span, so cap radius never changes joint length;
   * the trunk and the hindquarters are the barrel its producer published, read
   * by `QuadrupedBarrel.posed`. The returned attachment's parentLocal is
   * relative to the parent's primitive-centre TRS, not the generic skeleton's
   * upper-joint frame.
   *
   * @param animal A neutral quadruped: its producer's record and its parts with
   *   root-local rigid transforms.
   * @returns Independent limb/neck points and admitted fixed parent
   *   coordinates.
   * @throws {AutoMovieArchetypeRefusal} When the animal is no quadruped's.
   * @throws {RangeError} For malformed, missing, repeated or nonrigid bars,
   *   broken chains or detached upper joints.
   */
  export function read(animal: {
    archetype: string;
    record?: IAutoMovieArchetypeRecord;
    parts: readonly IAutoMovieModelPart[];
  }): IReadResult {
    const parts: readonly IAutoMovieModelPart[] = animal.parts;
    const indexed: Map<string, IAutoMovieModelPart> = new Map();
    for (const part of parts) {
      if (indexed.has(part.id))
        throw new RangeError(`Repeated quadruped part: ${part.id}`);
      indexed.set(part.id, part);
    }
    const names: readonly AutoMovieArchetypeQuadrupedBody.Bone[] = [
      "trunk",
      "hindquarters",
      "neck",
      "head",
      "tail",
      ...AutoMovieArchetypeQuadrupedBody.LIMBS.flatMap(
        (
          limb: AutoMovieArchetypeQuadrupedBody.Limb,
        ): AutoMovieArchetypeQuadrupedBody.Bone[] => [
          ...AutoMovieArchetypeQuadrupedBody.BONES[limb],
        ],
      ),
    ];
    const bars: Map<AutoMovieArchetypeQuadrupedBody.Bone, Bar> = new Map();
    const barrels: Record<QuadrupedAttachments.Parent, QuadrupedBarrel.IBar> = {
      trunk: QuadrupedBarrel.posed(animal, "trunk"),
      hindquarters: QuadrupedBarrel.posed(animal, "hindquarters"),
    };
    for (const bone of names) {
      const source: IAutoMovieModelPart | undefined = indexed.get(bone);
      if (source === undefined)
        throw new RangeError(`Missing actual quadruped bar: ${bone}`);
      const published: QuadrupedBarrel.IBar | undefined = QuadrupedBarrel.find(
        animal,
        bone,
      );
      bars.set(
        bone,
        published === undefined ? admit(source) : barrel(source, published),
      );
    }
    const neck: Bar = bar("neck");
    const head: Bar = bar("head");
    closure(
      neck.to,
      head.from,
      Math.max(neck.height, head.height),
      "neck/head",
    );
    closure(
      bar("trunk").from,
      bar("hindquarters").from,
      Math.max(bar("trunk").height, bar("hindquarters").height),
      "trunk/hindquarters",
    );
    const limbs: Readonly<
      Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
    > = {
      leftFore: chain("leftFore"),
      rightFore: chain("rightFore"),
      leftHind: chain("leftHind"),
      rightHind: chain("rightHind"),
    };
    return {
      limbs,
      neck: { ...neck.from },
      attachments: QuadrupedAttachments.read(limbs, {
        trunk: parent("trunk"),
        hindquarters: parent("hindquarters"),
      }),
    };

    /*
     * Require an already admitted named bar instead of asserting a map cast.
     */
    function bar(bone: AutoMovieArchetypeQuadrupedBody.Bone): Bar {
      const found: Bar | undefined = bars.get(bone);
      if (found === undefined)
        throw new RangeError(`Unprepared quadruped bar: ${bone}`);
      return found;
    }

    /*
     * The coarse body contract uses the barrel for both torso parents.
     */
    function parent(
      id: QuadrupedAttachments.Parent,
    ): QuadrupedAttachments.IParent {
      const actual: QuadrupedBarrel.IBar = barrels[id];
      return {
        from: actual.from,
        to: actual.to,
        section: actual.section,
        frame: actual.frame,
      };
    }

    /*
     * Every joint is simultaneously the preceding lower and following upper
     * endpoint.
     */
    function chain(
      limb: AutoMovieArchetypeQuadrupedBody.Limb,
    ): IAutoMovieVector3[] {
      const links: readonly Bar[] =
        AutoMovieArchetypeQuadrupedBody.BONES[limb].map(bar);
      const points: IAutoMovieVector3[] = [{ ...links[0]!.from }];
      for (let index: number = 0; index < links.length; index++) {
        const link: Bar = links[index]!;
        if (index > 0) {
          const previous: Bar = links[index - 1]!;
          closure(
            previous.to,
            link.from,
            Math.max(previous.height, link.height),
            `${limb}/${index}`,
          );
        }
        if (
          Math.abs(link.from.x - points[0]!.x) >
            roundoff(link.from, points[0]!, link.height) ||
          Math.abs(link.to.x - points[0]!.x) >
            roundoff(link.to, points[0]!, link.height)
        )
          throw new RangeError(
            `Actual ${limb} bars do not share their neutral sagittal plane`,
          );
        points.push({ ...link.to });
      }
      return points;
    }

    /*
     * One arithmetic-noise closure contract for axial and limb junctions.
     */
    function closure(
      left: IAutoMovieVector3,
      right: IAutoMovieVector3,
      length: number,
      label: string,
    ): void {
      const gap: number = Math.hypot(
        left.x - right.x,
        left.y - right.y,
        left.z - right.z,
      );
      if (gap > roundoff(left, right, length))
        throw new RangeError(
          `Actual quadruped junction ${label} has a gap: ${gap} m`,
        );
    }
  }

  /** The result of `read`. */
  export interface IReadResult {
    limbs: Readonly<
      Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
    >;
    neck: IAutoMovieVector3;
    attachments: Readonly<
      Record<
        AutoMovieArchetypeQuadrupedBody.Limb,
        QuadrupedAttachments.IAttachment
      >
    >;
  }

  /*
   * Admit a published barrel's root-local unit rigid frame.
   */
  function barrel(part: IAutoMovieModelPart, posed: QuadrupedBarrel.IBar): Bar {
    if (
      part.attachedBone !== null ||
      posed.length <= 0 ||
      posed.frame.scale.x !== 1 ||
      posed.frame.scale.y !== 1 ||
      posed.frame.scale.z !== 1
    )
      throw new RangeError(
        `Quadruped ${part.id} requires a root-local positive axis and a unit-scale transform`,
      );
    return {
      height: posed.length,
      from: posed.from,
      to: posed.to,
      frame: posed.frame,
    };
  }

  /*
   * Admit the positive primitive and root-local unit rigid frame before
   * decoding either endpoint.
   */
  function admit(part: IAutoMovieModelPart): Bar {
    if (
      part.geometry.type !== "primitive" ||
      (part.geometry.shape.type !== "cylinder" &&
        part.geometry.shape.type !== "capsule") ||
      part.transform === null ||
      part.attachedBone !== null
    )
      throw new RangeError(
        `Quadruped ${part.id} must be an actual root-local transformed rigid bar`,
      );
    const shape: typeof part.geometry.shape = part.geometry.shape;
    const frame: IAutoMovieTransform = part.transform;
    if (
      ![shape.height, shape.radius].every(
        (value: number): boolean => value > 0,
      ) ||
      frame.scale.x !== 1 ||
      frame.scale.y !== 1 ||
      frame.scale.z !== 1
    )
      throw new RangeError(
        `Quadruped ${part.id} requires positive dimensions and a unit-scale transform`,
      );
    const norm: number = Math.hypot(
      frame.rotation.x,
      frame.rotation.y,
      frame.rotation.z,
      frame.rotation.w,
    );
    if (Math.abs(norm - 1) > 64 * Number.EPSILON)
      throw new RangeError(`Quadruped ${part.id} requires a unit quaternion`);
    const offset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      frame.rotation,
      {
        x: 0,
        y: shape.height / 2,
        z: 0,
      },
    );
    const from: IAutoMovieVector3 = {
      x: frame.translation.x - offset.x,
      y: frame.translation.y - offset.y,
      z: frame.translation.z - offset.z,
    };
    const to: IAutoMovieVector3 = {
      x: frame.translation.x + offset.x,
      y: frame.translation.y + offset.y,
      z: frame.translation.z + offset.z,
    };
    const length: number = Math.hypot(
      to.x - from.x,
      to.y - from.y,
      to.z - from.z,
    );
    if (length <= 0)
      throw new RangeError(`Quadruped ${part.id} axis has no length`);
    return {
      height: shape.height,
      from,
      to,
      frame: {
        translation: { ...frame.translation },
        rotation: { ...frame.rotation },
        scale: { ...frame.scale },
      },
    };
  }

  /*
   * Bounded endpoint/rigid-transform arithmetic noise, independent of
   * visible-contact tolerances.
   */
  function roundoff(
    left: IAutoMovieVector3,
    right: IAutoMovieVector3,
    length: number,
  ): number {
    return (
      64 *
      Number.EPSILON *
      Math.max(
        1,
        Math.abs(length),
        Math.abs(left.x),
        Math.abs(left.y),
        Math.abs(left.z),
        Math.abs(right.x),
        Math.abs(right.y),
        Math.abs(right.z),
      )
    );
  }
}

/*
 * One admitted rigid bar, with independently owned geometric observations.
 */
interface Bar {
  /*
   * Source cylindrical span, excluding the rounded ends, metres.
   */
  height: number;
  /*
   * Primitive-centre frame, admitted rigid and copied.
   */
  frame: IAutoMovieTransform;
  /*
   * Directed upper axis endpoint, source model metres.
   */
  from: IAutoMovieVector3;
  /*
   * Directed lower axis endpoint, source model metres.
   */
  to: IAutoMovieVector3;
}
