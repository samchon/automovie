import {
  AutoMovieArchetypeDog,
  AutoMovieArchetypeEquineHobble,
  AutoMovieArchetypeFrame,
  AutoMovieArchetypeHobble,
  AutoMovieArchetypeHorse,
  AutoMovieArchetypeRide,
  type AutoMovieArchetypeEquine,
} from "@automovie/archetypes";
import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/** Keep the world and the model frame coincident in the local bore tests. */
const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieEngineQuaternion.identity(),
};

/**
 * Collar and cuff shells keep the open bore in their visible rigid geometry.
 *
 * Scenarios:
 *
 * 1. A 40 mm cannon and the dog neck both have a clear axis and bore.
 * 2. A midpoint is inside the leather and a point beyond is outside.
 * 3. Live cannon rotation carries all cuff cells and both strap anchors.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the canine collar and equine cuff bores, leather boundaries and carried rigid cells and anchors.
 * @evidence contracts/development/testing.md#behavioral-verification Builds both fitted models and probes actual solid cells along the axis, through leather and outside. Articulation must carry the cuff cells and both strap anchors.
 * @evidence contracts/development/testing.md#independent-expectations The test's selected leg scale and measured bore surfaces determine inside, leather and outside probes. Applying the authored parent rotation to unchanged local attachments gives the expected moved frame.
 */
export function test_archetypes_animals_annular_fittings(): void {
  const hobble: ReturnType<typeof AutoMovieArchetypeHobble.create> =
    AutoMovieArchetypeHobble.create(0.04, {
      strap: 0.4,
    });
  const cuffs = [
    { id: "leftCuff", cannon: "leftForeCannon", anchor: -0.048 },
    { id: "rightCuff", cannon: "rightForeCannon", anchor: 0.048 },
  ].map(({ id, cannon, anchor }) => ({
    id,
    cannon,
    anchor: { x: anchor, y: 0, z: 0 },
    index: hobble.parts.findIndex((part) => part.id === id),
    cells: hobble.parts
      .map((part, index) => ({ id: part.id, index }))
      .filter((part) => part.id.startsWith(id)),
  }));
  const hobbleShapes: IAutoMoviePhysicalShape[] = hobble.shapes();
  for (const { id, index } of cuffs) {
    probes(
      hobbleShapes.filter((value) => value.id.startsWith(id)),
      hobble.parts[index]!.transform!,
      0.04,
      0.008,
    );
  }
  const dog: ReturnType<typeof AutoMovieArchetypeDog.create> =
    AutoMovieArchetypeDog.create({
      mass: 22,
      cohort: "pet",
      collar: {
        width: 0.02,
        thickness: 0.003,
        leadLength: 0.6,
        leadRadius: 0.004,
      },
    });
  const neck: IAutoMovieModelPart = dog.parts.find(
    (part: IAutoMovieModelPart): boolean => part.id === "neck",
  )!;
  const collar: IAutoMovieModelPart = dog.parts.find(
    (part: IAutoMovieModelPart): boolean => part.id === "collar",
  )!;
  if (
    neck.geometry.type !== "primitive" ||
    (neck.geometry.shape.type !== "cylinder" &&
      neck.geometry.shape.type !== "capsule")
  )
    throw new Error("the collar test needs the producer's actual round neck");
  probes(
    dog
      .shapes()
      .filter((value: IAutoMoviePhysicalShape): boolean =>
        value.id.startsWith("collar"),
      ),
    collar.transform!,
    neck.geometry.shape.radius,
    0.003,
  );

  const horse: ReturnType<typeof AutoMovieArchetypeHorse.create> =
    AutoMovieArchetypeHorse.create({ tack: "bare" });
  const pitch: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const fittings = cuffs.map(({ id, cannon, anchor, cells }) => {
    const part: IAutoMovieModelPart = horse.parts.find(
      (candidate) => candidate.id === cannon,
    )!;
    if (
      part.geometry.type !== "primitive" ||
      (part.geometry.shape.type !== "cylinder" &&
        part.geometry.shape.type !== "capsule")
    )
      throw new Error(`the cuff test needs the actual round cannon ${cannon}`);
    const frame: IAutoMovieTransform = part.transform!;
    const center: IAutoMovieVector3 = AutoMovieArchetypeFrame.point(frame, {
      x: 0,
      y: part.geometry.shape.height / 2 - 0.05,
      z: 0,
    });
    return { id, cells, anchor, center, rotation: frame.rotation };
  });
  const carrier: ReturnType<
    typeof AutoMovieArchetypeRide.along<
      AutoMovieArchetypeEquine.Affordance,
      AutoMovieArchetypeEquine.Dimension
    >
  > = AutoMovieArchetypeRide.along(
    horse,
    {
      start: { x: 0, z: 0, heading: 0 },
      startSpeed: 1,
      cruise: 1,
      endSpeed: 1,
      legs: [{ kind: "straight", length: 2 }],
    },
    (state, seconds) => ({
      archetype: horse,
      placement: {
        ...state.placement,
        rotation: pitch(18 * seconds),
      },
    }),
  );
  const worn: ReturnType<typeof AutoMovieArchetypeEquineHobble.ride> =
    AutoMovieArchetypeEquineHobble.ride(hobble, carrier);
  for (const seconds of [1.3, 0.2, 1.75, 0.2]) {
    const actual = worn.at(seconds).archetype;
    const strap = actual.span("strap");
    const halfAngle: number = (Math.PI * seconds) / 20;
    const parent: IAutoMovieTransform = {
      ...AutoMovieArchetypeFrame.upright({ x: 0, y: 0, z: seconds }),
      rotation: { x: Math.sin(halfAngle), y: 0, z: 0, w: Math.cos(halfAngle) },
    };
    for (const { id, cells, anchor, center, rotation } of fittings) {
      const expected: IAutoMovieTransform = {
        translation: AutoMovieArchetypeFrame.point(parent, center),
        rotation: AutoMovieEngineQuaternion.multiply(parent.rotation, rotation),
        scale: parent.scale,
      };
      TestValidator.predicate(
        `${id} cells follow the cannon at ${seconds} seconds`,
        cells.length > 1 &&
          cells.every(({ id, index }): boolean => {
            const part: IAutoMovieModelPart | undefined = actual.parts[index];
            return (
              part?.id === id &&
              qclose(part.transform!.rotation, expected.rotation, 1e-12) &&
              vclose(part.transform!.translation, expected.translation, 1e-12)
            );
          }),
      );
      const end: IAutoMovieVector3 = id === "leftCuff" ? strap.from : strap.to;
      TestValidator.predicate(
        `${id} strap end follows the cuff at ${seconds} seconds`,
        vclose(end, AutoMovieArchetypeFrame.point(expected, anchor), 1e-12),
      );
    }
  }
}

/** Check the physical boundary the display emits for this open fitting. */
function probes(
  cells: readonly IAutoMoviePhysicalShape[],
  frame: IAutoMovieTransform,
  inner: number,
  thickness: number,
): void {
  TestValidator.predicate(
    "the fitting is made of visible convex material",
    cells.length > 1 &&
      cells.every(
        (cell: IAutoMoviePhysicalShape): boolean => cell.kind === "hull",
      ),
  );
  const distances: AutoMovieEnginePhysics.ISegmentDistance[] = cells.map(
    (cell) =>
      AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(cell)(IDENTITY),
  );
  function distance(radial: number, angle: number = 0): number {
    const point: IAutoMovieVector3 = AutoMovieArchetypeFrame.point(frame, {
      x: radial * Math.cos(angle),
      y: 0,
      z: radial * Math.sin(angle),
    });
    return Math.min(...distances.map((read): number => read(point, point)));
  }
  TestValidator.predicate(
    "the central bore retains the actual inner radius",
    nclose(distance(0), inner, 1e-10),
  );
  TestValidator.predicate(
    "a concentric body fits every way around the bore",
    Array.from(
      { length: 51 },
      (_: unknown, i: number): boolean => distance(inner - 1e-5, i * 0.782) > 0,
    ).every(Boolean),
  );
  TestValidator.predicate(
    "material spans the leather thickness",
    distance(inner + thickness / 2) < 0,
  );
  TestValidator.predicate(
    "the fitting has a finite outer boundary",
    distance(inner + thickness + 0.001) > 0,
  );
}
