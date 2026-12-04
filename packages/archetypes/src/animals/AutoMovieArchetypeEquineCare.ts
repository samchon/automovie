import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeRide } from "../core/AutoMovieArchetypeRide";
import { AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";
import {
  type IBar as IQuadrupedBarrelBar,
  posed as quadrupedBarrelPosed,
} from "../internal/quadruped-anatomy/QuadrupedBarrel";

/**
 * The places a handler touches when caring for an equid, read from its parts:
 * each side of the barrel to brush, the poll a headstall crosses, the head's
 * socket a halter is put on, the trunk's socket a saddle is laid on, and each
 * hoof to hold up.
 *
 * Each care point is a contact on the surface of one part, its frame's +Y the
 * outward normal and +X the direction a brush strokes along the coat (backward
 * along the barrel) or the bar's axis for a held hoof. A point is carried by
 * its part, so in any posed sample of the equid its frame is the rest frame
 * moved by that part's own rigid change.
 */
export namespace AutoMovieArchetypeEquineCare {
  /** The care points of one equid and their posed frames. */
  export interface IPoints {
    /** The care points at rest, model space. */
    affordances: readonly IAutoMovieAffordance[];

    /** A care point's world frame in a posed sample. */
    frame(
      sample: AutoMovieArchetypeRide.IPose<string, string>,
      id: string,
    ): IAutoMovieTransform;
  }

  /**
   * Read an equid's care points.
   *
   * @param animal The equid at rest.
   * @returns Its care points.
   */
  export function of(
    animal: Pick<AutoMovieArchetype, "archetype" | "record" | "parts">,
  ): IPoints {
    const parts: Map<string, IAutoMovieModelPart> = new Map(
      animal.parts.map(
        (part: IAutoMovieModelPart): [string, IAutoMovieModelPart] => [
          part.id,
          part,
        ],
      ),
    );
    const bound: Map<string, string> = new Map();
    const affordances: IAutoMovieAffordance[] = [];
    function add(
      id: string,
      part: string,
      point: IAutoMovieVector3,
      normal: IAutoMovieVector3,
      along: IAutoMovieVector3,
      held: number | null,
    ): void {
      bound.set(id, part);
      affordances.push({
        id,
        kind: held === null ? "surface" : "handle",
        frame: AutoMovieArchetypeFrame.facing(point, normal, along),
        extent: null,
        ...(held === null
          ? {}
          : { grip: "power", aperture: 2 * held, symmetry: "round" }),
      });
    }

    // The barrel's flanks at the middle of the trunk, stroked backward.
    const trunk: IQuadrupedBarrelBar = quadrupedBarrelPosed(animal, "trunk");
    const middle: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      trunk.from,
      trunk.to,
    )(0.5);
    const back: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(trunk.from, trunk.to),
    );
    for (const [id, sign] of [
      ["groomLeft", 1],
      ["groomRight", -1],
    ] as const)
      add(
        id,
        "trunk",
        AutoMovieEngineVector3.addScaled(
          middle,
          { x: sign, y: 0, z: 0 },
          trunk.section.halfWidth,
        ),
        { x: sign, y: 0, z: 0 },
        back,
        null,
      );

    // The poll's crown, dorsal to the head capsule's axis.
    const head: IBar = bar(parts.get("head")!);
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(head.to, head.from),
    );
    const up: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.addScaled({ x: 0, y: 1, z: 0 }, along, -along.y),
    );
    add(
      "poll",
      "head",
      AutoMovieEngineVector3.addScaled(head.from, up, head.radius),
      up,
      { x: 1, y: 0, z: 0 },
      null,
    );

    // The headgear socket is the head's own frame at the poll, +Y along the head and +X to the left: a fitted halter's `seat` (`createHalter`) is laid on it.
    bound.set("headgear", "head");
    affordances.push({
      id: "headgear",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.facing(head.from, along, {
        x: 1,
        y: 0,
        z: 0,
      }),
      extent: null,
    });

    // The saddle socket is the model's own frame carried by the trunk: a saddle prop made in that frame (`EquineSaddleProp`) is laid on it.
    bound.set("saddle", "trunk");
    affordances.push({
      id: "saddle",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright({ x: 0, y: 0, z: 0 }),
      extent: null,
    });

    // Each hoof held round the middle of its pastern bar, a handle whose frame lies on the bar's axis with its outer side as the normal, as a handler beside the limb takes it.
    for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
      const id: AutoMovieArchetypeQuadrupedBody.Bone =
        AutoMovieArchetypeQuadrupedBody.BONES[limb][3];
      const pastern: IBar = bar(parts.get(id)!);
      const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(pastern.to, pastern.from),
      );
      const sign: number = limb.startsWith("left") ? 1 : -1;
      const outside: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.addScaled(
          { x: sign, y: 0, z: 0 },
          axis,
          -sign * axis.x,
        ),
      );
      add(
        `${limb}Hoof`,
        id,
        AutoMovieEngineVector3.prepareLerp(pastern.from, pastern.to)(0.5),
        outside,
        axis,
        pastern.radius,
      );
    }
    const bindings: Map<string, IBinding> = new Map(
      affordances.map((record): [string, IBinding] => {
        const part: string = bound.get(record.id)!;
        const was: IAutoMovieTransform = parts.get(part)!.transform!;
        return [
          record.id,
          {
            part,
            index: animal.parts.findIndex((candidate) => candidate.id === part),
            record,
            origin: { ...was.translation },
            inverse: AutoMovieEngineQuaternion.inverse(was.rotation),
          },
        ];
      }),
    );
    return {
      affordances,
      frame: (
        sample: AutoMovieArchetypeRide.IPose<string, string>,
        id: string,
      ): IAutoMovieTransform => {
        const binding: IBinding | undefined = bindings.get(id);
        if (binding === undefined)
          throw new AutoMovieArchetypeRefusal({
            kind: "parameter",
            archetype: "equid",
            axis: "point",
            value: id,
            feasible: { kind: "alternatives", values: [...bound.keys()] },
            reason: `no care point ${id}`,
            fix: "name one of the equid's care points",
          });
        const posed: readonly IAutoMovieModelPart[] = sample.archetype.parts;
        const indexed: IAutoMovieModelPart | undefined = posed[binding.index];
        const now: IAutoMovieTransform = (
          indexed?.id === binding.part
            ? indexed
            : posed.find((candidate) => candidate.id === binding.part)!
        ).transform!;
        const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          now.rotation,
          binding.inverse,
        );
        return AutoMovieArchetypeFrame.compose(
          sample.placement,
          AutoMovieArchetypeFrame.move(
            {
              rotation: turn,
              translation: AutoMovieEngineVector3.subtract(
                now.translation,
                AutoMovieEngineQuaternion.rotateVector(turn, binding.origin),
              ),
            },
            binding.record.frame,
          ),
        );
      },
    };
  }

  interface IBinding {
    part: string;
    index: number;
    record: IAutoMovieAffordance;
    origin: IAutoMovieVector3;
    inverse: IAutoMovieQuaternion;
  }

  /*
   * A bar part's axis and radius, model space.
   */
  interface IBar {
    /*
     * Its start.
     */
    from: IAutoMovieVector3;

    /*
     * Its end.
     */
    to: IAutoMovieVector3;

    /*
     * Its radius, metres.
     */
    radius: number;
  }

  /*
   * Read a bar part's axis.
   */
  function bar(part: IAutoMovieModelPart): IBar {
    const geometry: IAutoMovieModelPart["geometry"] = part.geometry;
    if (
      geometry.type !== "primitive" ||
      (geometry.shape.type !== "capsule" && geometry.shape.type !== "cylinder")
    )
      throw new RangeError(`The ${part.id} is not a bar`);
    const half: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      part.transform!.rotation,
      { x: 0, y: geometry.shape.height / 2, z: 0 },
    );
    return {
      from: AutoMovieEngineVector3.subtract(part.transform!.translation, half),
      to: AutoMovieEngineVector3.add(part.transform!.translation, half),
      radius: geometry.shape.radius,
    };
  }
}
