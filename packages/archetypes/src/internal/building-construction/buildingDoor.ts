import {
  AutoMovieEngineFraming,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieClip,
  IAutoMovieComputeModelRestExtent,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieMotionHumanObject,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieTravelMotionRevolute,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeDoor } from "../../architecture/AutoMovieArchetypeDoor";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { ArchetypeShapes } from "../path-clearance/ArchetypeShapes";
import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";

/*
 * Divide the standard door into a fixed frame and a portable hinge-root leaf.
 *
 * The wall cut uses the fixed frame's measured extent. The moving leaf's
 * geometry and handle points share the same leaf-frame coordinates; a normal
 * staged node rotation carries both. Shot time comes from the caller.
 *
 * The leaf frame is the one an opening panel reads: its origin is the leaf's
 * bottom corner on the hinge line, in the plane of the leaf face the hinge sits
 * on, and its +X runs along the leaf toward the latch edge. A right-hinged
 * leaf runs toward the door's -X, so its frame is turned a half turn about +Y;
 * the panel's `width` by `height` rectangle from the frame origin then covers
 * the leaf for either hand. The hinge axis is the door's own, `(0, s, 0)` with
 * `s` the hinge side, and a half turn about +Y leaves that axis unchanged.
 */
export function buildingDoor(
  id: string,
  opening: AutoMovieArchetypeEnvironment.IBuildingDoorOpening,
  seed: number | undefined,
): buildingDoor.IDoor {
  const door: AutoMovieArchetype<
    AutoMovieArchetypeDoor.Affordance,
    AutoMovieArchetypeDoor.Dimension
  > = AutoMovieArchetypeDoor.create(
    { ...opening.door, kind: "hinged", id },
    seed,
  );
  const hinge: IAutoMovieAffordance = door.affordance("hinge");
  const hingeParts: string[] | undefined = hinge.parts;
  if (hingeParts === undefined)
    throw new Error(`door "${id}" has no hinge parts`);
  const axis: IAutoMovieVector3 = AutoMovieArchetypeFrame.axis(
    hinge.frame,
    "y",
  );
  // The door hinges on +X for a right hand, where its axis points up.
  const right: boolean = axis.y > 0;
  const leafFrame: IAutoMovieTransform = {
    translation: AutoMovieEngineVector3.create(
      hinge.frame.translation.x,
      0,
      hinge.frame.translation.z,
    ),
    rotation: right
      ? AutoMovieEngineQuaternion.prepareAxisAngle(
          AutoMovieEngineVector3.create(0, 1, 0),
        )(180)
      : AutoMovieEngineQuaternion.identity(),
    scale: AutoMovieEngineVector3.create(1, 1, 1),
  };
  const moving: string[] = [...hingeParts];
  // What an affordance rides, the latest where an id is declared twice.
  const ridden = (carrier: string): string | undefined => {
    for (let k: number = door.affordances.length - 1; k >= 0; --k)
      if (door.affordances[k]!.id === carrier)
        return door.affordances[k]!.rides;
    return undefined;
  };
  const mobileAffordances: IAutoMovieAffordance[] = door.affordances.filter(
    (affordance: IAutoMovieAffordance): boolean => {
      // The door producer already supplies an acyclic carrier chain.
      let carrier: string | undefined = affordance.rides;
      while (carrier !== undefined && carrier !== hinge.id)
        carrier = ridden(carrier);
      return carrier === hinge.id;
    },
  );
  for (const affordance of mobileAffordances)
    for (const part of affordance.parts ?? [])
      if (!moving.includes(part)) moving.push(part);
  const fixed: IAutoMovieModel = {
    id: `${id}/frame`,
    name: "door frame",
    origin: "generated",
    acoustic: door.acoustic,
    parts: door.parts.filter(
      (part: IAutoMovieModelPart): boolean => !moving.includes(part.id),
    ),
    skeleton: null,
    body: null,
    materials: door.materials,
    asset: null,
  };
  const leafParts: IAutoMovieModelPart[] = door.parts
    .filter((part: IAutoMovieModelPart): boolean => moving.includes(part.id))
    .map(
      (part: IAutoMovieModelPart): IAutoMovieModelPart => ({
        ...part,
        transform: relativeToFrame(
          part.transform ??
            AutoMovieArchetypeFrame.upright(
              AutoMovieEngineVector3.create(0, 0, 0),
            ),
          leafFrame,
        ),
      }),
    );
  const readShapes = ArchetypeShapes.prepare(leafParts)(leafParts, leafParts);
  const leaf: IAutoMovieModel & IAutoMovieMotionHumanObject.IModel = {
    id,
    name: "door leaf",
    origin: "generated",
    acoustic: door.acoustic,
    parts: leafParts,
    // The hand closes on the same leaf and hardware that ride the hinge.
    shapes: readShapes,
    skeleton: null,
    body: null,
    affordances: mobileAffordances.flatMap(
      (affordance: IAutoMovieAffordance): IAutoMovieAffordance[] => {
        if (affordance.kind !== "handle" && affordance.kind !== "surface")
          return [];
        const { rides, ...rest } = affordance;
        return [{ ...rest, frame: relativeToFrame(rest.frame, leafFrame) }];
      },
    ),
    materials: door.materials,
    asset: null,
  };
  const bounds: IAutoMovieComputeModelRestExtent.IResult =
    AutoMovieEngineFraming.computeModelRestExtent(fixed);
  if (bounds === null) throw new Error(`door "${id}" has no fixed frame`);
  const aperture: IAutoMovieAffordance = door.affordance("aperture");
  const travel: number = hinge.travel! * AutoMovieEngineQuaternion.DEG2RAD;

  return {
    fixed,
    leaf,
    leafFrame,
    width: bounds.max.x - bounds.min.x,
    height: bounds.max.y,
    clearWidth: aperture.width!,
    clearHeight: aperture.height!,
    clearCenter: aperture.frame.translation.x,
    // The door producer's leaf is one box of these sizes on the threshold.
    panel: {
      width: door.dimensions.width!,
      height: door.dimensions.height!,
      motion: {
        kind: "revolute",
        axis: AutoMovieEngineVector3.create(0, right ? 1 : -1, 0),
        pivot: AutoMovieEngineVector3.create(0, 0, 0),
        min: 0,
        max: travel,
      },
      open:
        opening.swing === undefined
          ? travel
          : opening.swing.degrees * AutoMovieEngineQuaternion.DEG2RAD,
    },
    clip: (rotation: IAutoMovieQuaternion): IAutoMovieClip | null => {
      const swing: AutoMovieArchetypeEnvironment.IBuildingDoorOpening["swing"] =
        opening.swing;
      if (swing === undefined) return null;
      const { from, to, degrees } = swing;
      if (
        from < 0 ||
        to <= from ||
        degrees <= 0 ||
        degrees >= 180 ||
        degrees > hinge.travel!
      )
        throw new Error(
          `door "${id}" needs increasing nonnegative shot seconds and a swing within hinge travel below 180 degrees`,
        );
      const last: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        rotation,
        AutoMovieEngineQuaternion.prepareAxisAngle(axis)(degrees),
      );
      return {
        id: `${id}/swing`,
        name: "door swing",
        duration: to,
        loop: "none",
        tracks: [
          {
            channel: { kind: "node", node: id, path: "rotation" },
            times: [from, to],
            values: [
              rotation.x,
              rotation.y,
              rotation.z,
              rotation.w,
              last.x,
              last.y,
              last.z,
              last.w,
            ],
            interpolation: "linear",
          },
        ],
      };
    },
  };
}

/*
 * Measured aperture and linked stage models of an existing door instance.
 */
export namespace buildingDoor {
  /*
   * One source door expressed as an aperture plus fixed and moving geometry.
   */
  export interface IDoor {
    /*
     * Fixed frame in the aperture's original sill-centered coordinates.
     */
    readonly fixed: IAutoMovieModel;

    /*
     * Articulated leaf drawn as one model under the stage node at the leaf
     * frame.
     */
    readonly leaf: IAutoMovieModel;

    /*
     * Leaf frame in the aperture's sill-centered coordinates, metres: origin at
     * the leaf's bottom hinge corner on the hinge face, +X toward the latch.
     */
    readonly leafFrame: IAutoMovieTransform;

    /*
     * Wall cut width and height measured from the fixed frame, metres.
     */
    readonly width: number;
    readonly height: number;

    /*
     * Clear passage width and crosswise center after the leaf swings, metres.
     */
    readonly clearWidth: number;

    /*
     * Clear aperture height below the frame's head, metres.
     */
    readonly clearHeight: number;
    readonly clearCenter: number;

    /*
     * The leaf's travel as one opening panel reads it in the leaf frame.
     */
    readonly panel: IPanel;

    /*
     * Make the optional authored swing using the closed world orientation of
     * the leaf frame and shot seconds.
     */
    readonly clip: (rotation: IAutoMovieQuaternion) => IAutoMovieClip | null;
  }

  /*
   * The leaf's panel rectangle, hinge and the travel its `open` state gives.
   */
  export interface IPanel {
    /*
     * Leaf width along the leaf frame's +X and height along its +Y, metres.
     */
    readonly width: number;
    readonly height: number;

    /*
     * The hinge in the leaf frame, travelling from rest to the hinge's travel.
     */
    readonly motion: IAutoMovieTravelMotionRevolute;

    /*
     * Radians the `open` state turns: the authored swing, else the travel.
     */
    readonly open: number;
  }
}

/*
 * Re-express a door-local transform in the leaf frame.
 */
function relativeToFrame(
  transform: IAutoMovieTransform,
  frame: IAutoMovieTransform,
): IAutoMovieTransform {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    frame.rotation,
  );
  return {
    ...transform,
    translation: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(transform.translation, frame.translation),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(inverse, transform.rotation),
  };
}
