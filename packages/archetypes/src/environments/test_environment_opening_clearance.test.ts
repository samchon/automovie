import {
  AutoMovieArchetypeDrinkware,
  AutoMovieArchetypeMoldedCrate,
} from "@automovie/archetypes";
import {
  AutoMovieEngineBuiltEnvironment,
  AutoMovieEngineBuiltEnvironmentWorkflow,
  AutoMovieEngineFraming,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentItem,
  IAutoMovieModel,
  IAutoMovieMovablePanel,
  IAutoMovieOpeningClearance,
  IAutoMovieOpeningPanelPlacement,
  IAutoMovieOpeningSweep,
  IAutoMoviePropBox,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";
import { AutoMovieArchetypeEnvironmentFurnishing } from "./AutoMovieArchetypeEnvironmentFurnishing";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { environmentLiftSchedule } from "../../../../tooling/test-runner/src/support/archetypes/environments/environmentLiftSchedule";

/**
 * Pin where an opening's moving leaf meets the staged set: exactly for a
 * vertical hinge or a horizontal slide, by boxes otherwise, never for the
 * building's own pieces and independent of set order.
 *
 * Scenarios:
 *
 * 1. A crate inside a stock door's swing reports `exact`, with `blockedAt` the
 *    least polar angle, from the closed leaf toward the open one, of the
 *    crate's corners, all inside the leaf's disc.
 * 2. A cup in the square corner beyond the leaf's arc is not reported, though the
 *    panel's envelope box holds it.
 * 3. A crate behind the door, on the side it swings away from, is not reported.
 * 4. A crate beside a lift landing doorway, 0.1 m past the closed left leaf's
 *    leading edge, reports `exact` with `blockedAt` 0.1 m.
 * 5. The same building with a tilted hinge axis reports the swing crate `bounds`
 *    with `blockedAt` null.
 * 6. No finding pairs a building's panel with that building's own frame, walls or
 *    leaf.
 * 7. Reversing the set order and the building order leaves the findings unchanged.
 */
export function test_environment_opening_clearance(): void {
  const crate: IAutoMovieModel = AutoMovieArchetypeMoldedCrate.create({}, 1021);
  const cup: IAutoMovieModel = AutoMovieArchetypeDrinkware.create({
    kind: "cup",
  });
  const crateRest: IAutoMoviePropBox =
    AutoMovieEngineFraming.computeModelRestExtent(crate)!;
  const cupRest: IAutoMoviePropBox =
    AutoMovieEngineFraming.computeModelRestExtent(cup)!;
  const house: ReturnType<typeof AutoMovieArchetypeEnvironment.building> =
    AutoMovieArchetypeEnvironment.building({
      type: "levels",
      levels: [
        {
          id: "ground",
          rooms: {
            hall: {
              type: "rectangle",
              value: { x: 0, z: 0, width: 6, depth: 4 },
            },
          },
          openings: [
            {
              id: "entry",
              kind: "door",
              between: { from: "hall", to: null },
              edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } },
              door: { hinge: "right" },
              swing: { from: 0, to: 1, degrees: 90 },
            },
          ],
        },
      ],
    });
  const lift: AutoMovieArchetypeEnvironment.ILiftDefinition =
    AutoMovieArchetypeEnvironment.lift({
      stops: { ground: { type: "height", height: 0 }, upper: 3.4 },
      gap: 0.055,
      landingDepth: 1.2,
      car: { callHeight: 1.18 },
      schedule: environmentLiftSchedule,
    });

  // The closed and open leaves of both doorways, from the bare buildings.
  const probe: IAutoMovieEnvironment = AutoMovieArchetypeEnvironment.create({
    id: "clearance",
    items: {
      house: { use: house },
      lift: { at: { x: 20, y: 0, z: 0 }, use: lift },
    },
  });
  const [building, shaft] = probe.builtEnvironments as [
    IAutoMovieBuiltEnvironment,
    IAutoMovieBuiltEnvironment,
  ];
  const door: IAutoMovieMovablePanel = panelOf(building, "ground/entry");
  const closed: IAutoMovieOpeningPanelPlacement =
    AutoMovieEngineBuiltEnvironment.openingPanelPlacements(
      building,
      "ground/entry",
      "closed",
    )[0]!;
  const opened: IAutoMovieOpeningPanelPlacement =
    AutoMovieEngineBuiltEnvironment.openingPanelPlacements(
      building,
      "ground/entry",
      "open",
    )[0]!;
  const hinge: IAutoMovieVector3 = closed.position;
  const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    closed.rotation,
    { x: 1, y: 0, z: 0 },
  );
  const out: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    opened.rotation,
    { x: 1, y: 0, z: 0 },
  );
  const width: number = door.width;

  // The origin that centres a model's rest box at `a` along the closed leaf
  // and `b` along the open one from the hinge, standing on the floor.
  function beside(
    rest: IAutoMoviePropBox,
    a: number,
    b: number,
  ): IAutoMovieVector3 {
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      hinge,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(along, a),
        AutoMovieEngineVector3.scale(out, b),
      ),
    );
    return {
      x: centre.x - (rest.min.x + rest.max.x) / 2,
      y: hinge.y - rest.min.y,
      z: centre.z - (rest.min.z + rest.max.z) / 2,
    };
  }
  function item(
    model: IAutoMovieModel,
    at: IAutoMovieVector3,
  ): IAutoMovieEnvironmentItem {
    return { at, use: AutoMovieArchetypeEnvironmentFurnishing.prop({ model }) };
  }
  const halfAlong: number =
    (Math.abs(along.x) * (crateRest.max.x - crateRest.min.x) +
      Math.abs(along.z) * (crateRest.max.z - crateRest.min.z)) /
    2;
  const halfOut: number =
    (Math.abs(out.x) * (crateRest.max.x - crateRest.min.x) +
      Math.abs(out.z) * (crateRest.max.z - crateRest.min.z)) /
    2;
  const cupHalf: number =
    Math.max(cupRest.max.x - cupRest.min.x, cupRest.max.z - cupRest.min.z) / 2;
  const corner: number = (width / Math.SQRT2 + width) / 2;

  // The left landing leaf slides along its own run.
  const leaf: IAutoMovieMovablePanel = panelOf(shaft, "stops/ground/opening");
  const rest: IAutoMovieOpeningPanelPlacement =
    AutoMovieEngineBuiltEnvironment.openingPanelPlacements(
      shaft,
      "stops/ground/opening",
      "closed",
    )[0]!;
  const run: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rest.rotation,
    AutoMovieEngineVector3.normalize(leaf.motion.axis),
  );
  const crateRun: number =
    (Math.abs(run.x) * (crateRest.max.x - crateRest.min.x) +
      Math.abs(run.z) * (crateRest.max.z - crateRest.min.z)) /
    2;
  const landing: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    rest.position,
    AutoMovieEngineVector3.scale(run, leaf.width + 0.1 + crateRun),
  );

  const swingAt: IAutoMovieVector3 = beside(
    crateRest,
    halfAlong + 0.1,
    halfOut + 0.1,
  );
  const environment: IAutoMovieEnvironment =
    AutoMovieArchetypeEnvironment.create({
      id: "clearance",
      items: {
        house: { use: house },
        lift: { at: { x: 20, y: 0, z: 0 }, use: lift },
        swing: item(crate, swingAt),
        corner: item(cup, beside(cupRest, corner, corner)),
        behind: item(crate, beside(crateRest, width / 2, -(halfOut + 0.1))),
        landing: item(crate, {
          x: landing.x - (crateRest.min.x + crateRest.max.x) / 2,
          y: rest.position.y - crateRest.min.y,
          z: landing.z - (crateRest.min.z + crateRest.max.z) / 2,
        }),
      },
    });

  // Scenario 1: the hand-computed first contact is the least polar angle of
  // the crate's plan corners about the hinge, all of them inside the disc.
  const corners: IAutoMovieVector3[] = [
    crateRest.min.x,
    crateRest.max.x,
  ].flatMap((x: number): IAutoMovieVector3[] =>
    [crateRest.min.z, crateRest.max.z].map(
      (z: number): IAutoMovieVector3 => ({
        x: swingAt.x + x - hinge.x,
        y: 0,
        z: swingAt.z + z - hinge.z,
      }),
    ),
  );
  TestValidator.predicate(
    "the swing crate lies inside the leaf's disc on its opening side",
    corners.every(
      (offset: IAutoMovieVector3): boolean =>
        Math.hypot(offset.x, offset.z) < width &&
        AutoMovieEngineVector3.dot(offset, out) > 0 &&
        AutoMovieEngineVector3.dot(offset, along) > 0,
    ),
  );
  const expected: number = Math.min(
    ...corners.map((offset: IAutoMovieVector3): number =>
      Math.atan2(
        AutoMovieEngineVector3.dot(offset, out),
        AutoMovieEngineVector3.dot(offset, along),
      ),
    ),
  );
  const found: IAutoMovieOpeningClearance[] = [...environment.clearance];
  TestValidator.predicate(
    "the swing crate and the landing crate are the only findings",
    found.length === 2 &&
      found[0]!.building === "clearance/house" &&
      found[0]!.opening === "ground/entry" &&
      found[0]!.panel === "leaf" &&
      found[0]!.node === "clearance/swing" &&
      found[0]!.basis === "exact" &&
      nclose(found[0]!.blockedAt!, expected, 1e-9) &&
      found[1]!.building === "clearance/lift" &&
      found[1]!.opening === "stops/ground/opening" &&
      found[1]!.panel === "leftDoor" &&
      found[1]!.node === "clearance/landing" &&
      found[1]!.basis === "exact" &&
      nclose(found[1]!.blockedAt!, 0.1, 1e-9),
  );

  // Scenario 2: the envelope box holds the corner cup the arc never reaches.
  const sweep: IAutoMovieOpeningSweep =
    AutoMovieEngineBuiltEnvironment.openingSweepEnvelope(
      building,
      "ground/entry",
    )[0]!;
  TestValidator.predicate(
    "the corner cup lies in the envelope box beyond the leaf's arc",
    (corner - cupHalf) * Math.SQRT2 > width &&
      corner + cupHalf < width &&
      (["x", "z"] satisfies ("x" | "z")[]).every(
        (axis: "x" | "z"): boolean =>
          sweep.min[axis] <= hinge[axis] + corner * (along[axis] + out[axis]) &&
          hinge[axis] + corner * (along[axis] + out[axis]) <= sweep.max[axis],
      ),
  );

  // Scenario 5: a hinge tilted off vertical falls back to the envelope box.
  const tilted: IAutoMovieBuiltEnvironment = {
    ...building,
    openings: building.openings.map(
      (opening: IAutoMovieBuiltOpening): IAutoMovieBuiltOpening =>
        opening.operation === undefined
          ? opening
          : {
              ...opening,
              operation: {
                ...opening.operation,
                panels: opening.operation.panels.map(
                  (panel: IAutoMovieMovablePanel): IAutoMovieMovablePanel => ({
                    ...panel,
                    motion: {
                      ...panel.motion,
                      axis: AutoMovieEngineVector3.add(panel.motion.axis, {
                        x: 0.2,
                        y: 0,
                        z: 0,
                      }),
                    },
                  }),
                ),
              },
            },
    ),
  };
  const leaning: IAutoMovieOpeningClearance[] =
    AutoMovieEngineBuiltEnvironmentWorkflow.environmentOpeningClearance({
      set: environment.stage.set,
      models: environment.runtime.models,
      buildings: [tilted],
    });
  TestValidator.predicate(
    "a tilted hinge reports the swing crate by bounds",
    leaning.some(
      (finding: IAutoMovieOpeningClearance): boolean =>
        finding.node === "clearance/swing" &&
        finding.basis === "bounds" &&
        finding.blockedAt === null,
    ) &&
      leaning.every(
        (finding: IAutoMovieOpeningClearance): boolean =>
          finding.basis === "bounds",
      ),
  );

  // Scenario 6: the building's own pieces, the leaf touching its frame among
  // them, are never paired with its panels.
  const own: Set<string> = new Set(
    [building, shaft, tilted].flatMap(
      (record: IAutoMovieBuiltEnvironment): string[] =>
        record.elements
          .filter(
            (element: IAutoMovieBuiltElement): boolean =>
              element.model !== null,
          )
          .map(
            (element: IAutoMovieBuiltElement): string =>
              `${record.id}/${element.id}`,
          ),
    ),
  );
  TestValidator.predicate(
    "no finding pairs a building with its own pieces",
    own.has("clearance/house/ground/entry/frame") &&
      [...found, ...leaning].every(
        (finding: IAutoMovieOpeningClearance): boolean =>
          !own.has(finding.node),
      ),
  );

  // Scenario 7: set and building order do not change the findings.
  TestValidator.equals(
    "reversing the set and the buildings changes nothing",
    AutoMovieEngineBuiltEnvironmentWorkflow.environmentOpeningClearance({
      set: [...environment.stage.set].reverse(),
      models: [...environment.runtime.models].reverse(),
      buildings: [...environment.builtEnvironments].reverse(),
    }),
    found,
  );
}

/*
 * The one panel of an opening's operation.
 */
function panelOf(
  environment: IAutoMovieBuiltEnvironment,
  opening: string,
): IAutoMovieMovablePanel {
  return environment.openings.find(
    (entry: IAutoMovieBuiltOpening): boolean => entry.id === opening,
  )!.operation!.panels[0]!;
}
