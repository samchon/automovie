import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type { IAutoMovieConstraintViolation, IAutoMovieServiceNetwork, IAutoMovieServiceNode, IAutoMovieServicePenetration, IAutoMovieServicePort, IAutoMovieServiceSegment, IAutoMovieServiceSystem, IAutoMovieValidation } from "@automovie/interface";
import { AutoMovieEngineService } from "../../../service/AutoMovieEngineService";
import { hasViolation } from "../archetypes/hasViolation";
import { namedFacts } from "../archetypes/namedFacts";
import { violationCount } from "../archetypes/violationCount";
import { withNode } from "./serviceFixturesInternal/withNode";
import { withPort } from "./serviceFixturesInternal/withPort";
import { withSegment } from "./serviceFixturesInternal/withSegment";
import { withSystem } from "./serviceFixturesInternal/withSystem";

/**
 * Run the original load-direction, spatial, root, state and numeric defect
 * cases after the earlier test_service_network_defects cases. The original
 * clean network and refusal closure are borrowed unchanged; this helper
 * registers no separate test or host.
 */
export function assertServiceNetworkSpatialDefects(
  clean: IAutoMovieServiceNetwork,
  refuse: (network?: IAutoMovieServiceNetwork) => IAutoMovieValidation,
): void {
  const discharging: IAutoMovieValidation = refuse(
    withSystem(
      clean,
      "waste",
      (entry: IAutoMovieServiceSystem): IAutoMovieServiceSystem => ({
        ...entry,
        capacity: 0.0005,
      }),
    ),
  );
  assert.deepEqual(namedFacts([
      [
        "supplyReadsItsInlets",
        () =>
          nclose(
            AutoMovieEngineService.serviceSystemLoad({
              network: clean,
              system: clean.systems[0]!,
            }),
            0.0002,
            1e-15,
          ),
      ],
      [
        "stackReadsItsOutlets",
        () =>
          nclose(
            AutoMovieEngineService.serviceSystemLoad({
              network: clean,
              system: clean.systems[2]!,
            }),
            0.001,
            1e-15,
          ),
      ],
      [
        "refused",
        () => hasViolation(discharging, "range", "$input.systems[2].capacity"),
      ],
      [
        "overshoot",
        () =>
          discharging.success === false &&
          discharging.violations.some(
            (item: IAutoMovieConstraintViolation): boolean =>
              nclose(item.overshoot ?? -1, 0.0005, 1e-15),
          ),
      ],
      ["alone", () => violationCount(discharging) === 1],
    ]), {
      supplyReadsItsInlets: true,
      stackReadsItsOutlets: true,
      refused: true,
      overshoot: true,
      alone: true,
    }, "a stack is loaded by what discharges into it, not by what it receives");

  const strayPort: IAutoMovieValidation = refuse(
    withSegment(
      withPort(
        clean,
        "bath-light-in",
        (entry: IAutoMovieServicePort): IAutoMovieServicePort => ({
          ...entry,
          position: { x: 8.2, y: 2.95, z: 3 },
        }),
      ),
      "lighting-run",
      (run: IAutoMovieServiceSegment): IAutoMovieServiceSegment => ({
        ...run,
        route: [
          { x: 8.5, y: 2.95, z: 3 },
          { x: 8.2, y: 2.95, z: 3 },
        ],
        penetrations: [],
      }),
    ),
  );
  assert.deepEqual(namedFacts([
      [
        "refused",
        () =>
          hasViolation(strayPort, "type", "$input.nodes[13].ports[0].position"),
      ],
      [
        "named",
        () =>
          strayPort.success === false &&
          strayPort.violations.some(
            (item: IAutoMovieConstraintViolation): boolean =>
              item.expected.includes(
                'service port "bath-light-in" of node "bath-light" stands outside logical space "bath"',
              ),
          ),
      ],
      [
        "nodeUnaccused",
        () =>
          strayPort.success === false &&
          strayPort.violations.every(
            (item: IAutoMovieConstraintViolation): boolean =>
              item.path !== "$input.nodes[13].position",
          ),
      ],
      [
        "onlyDefect",
        () =>
          strayPort.success === false &&
          strayPort.violations.filter(
            (item: IAutoMovieConstraintViolation): boolean =>
              item.severity === "error",
          ).length === 1,
      ],
    ]), { refused: true, named: true, nodeUnaccused: true, onlyDefect: true }, "a port may not stand in a room its own fitting is not in");

  const orphan: IAutoMovieValidation = refuse({
    ...clean,
    segments: clean.segments.filter(
      (entry: IAutoMovieServiceSegment): boolean => entry.id !== "cold-branch",
    ),
  });
  assert.deepEqual(namedFacts([
      [
        "emitterStub",
        () => hasViolation(orphan, "type", "$input.nodes[8].ports[1]"),
      ],
      [
        "consumerStub",
        () => hasViolation(orphan, "type", "$input.nodes[9].ports[0]"),
      ],
      ["orphan", () => hasViolation(orphan, "type", "$input.nodes[9]")],
      [
        "exactly",
        () => orphan.success === false && orphan.violations.length === 3,
      ],
    ]), { emitterStub: true, consumerStub: true, orphan: true, exactly: true }, "deleting one branch leaves two stubs and one orphan, and nothing else");

  const missingRoot: IAutoMovieValidation = refuse(
    withSystem(
      clean,
      "cold",
      (entry: IAutoMovieServiceSystem): IAutoMovieServiceSystem => ({
        ...entry,
        root: "nowhere",
      }),
    ),
  );
  const foreignRoot: IAutoMovieValidation = refuse(
    withSystem(
      clean,
      "cold",
      (entry: IAutoMovieServiceSystem): IAutoMovieServiceSystem => ({
        ...entry,
        root: "floor-gully",
      }),
    ),
  );
  const receivingRoot: IAutoMovieValidation = refuse(
    withSystem(
      clean,
      "cold",
      (entry: IAutoMovieServiceSystem): IAutoMovieServiceSystem => ({
        ...entry,
        root: "basin",
      }),
    ),
  );
  const emittingRoot: IAutoMovieValidation = refuse(
    withSystem(
      clean,
      "waste",
      (entry: IAutoMovieServiceSystem): IAutoMovieServiceSystem => ({
        ...entry,
        root: "floor-gully",
      }),
    ),
  );
  assert.deepEqual(namedFacts([
      [
        "missing",
        () => hasViolation(missingRoot, "type", "$input.systems[0].root"),
      ],
      [
        "foreign",
        () => hasViolation(foreignRoot, "type", "$input.systems[0].root"),
      ],
      [
        "receiving",
        () => hasViolation(receivingRoot, "type", "$input.systems[0].root"),
      ],
      [
        "emitting",
        () => hasViolation(emittingRoot, "type", "$input.systems[2].root"),
      ],
    ]), { missing: true, foreign: true, receiving: true, emitting: true }, "a root must exist, belong to its system, and face the way the flow does");

  const placement: IAutoMovieValidation = refuse(
    withNode(
      clean,
      "basin",
      (entry: IAutoMovieServiceNode): IAutoMovieServiceNode => ({
        ...entry,
        space: "attic",
        element: "ghost",
      }),
    ),
  );
  const outside: IAutoMovieValidation = refuse(
    withNode(
      clean,
      "basin",
      (entry: IAutoMovieServiceNode): IAutoMovieServiceNode => ({
        ...entry,
        position: { x: 9, y: 0.9, z: 1 },
      }),
    ),
  );
  assert.deepEqual(namedFacts([
      ["space", () => hasViolation(placement, "type", "$input.nodes[9].space")],
      [
        "element",
        () => hasViolation(placement, "type", "$input.nodes[9].element"),
      ],
      [
        "outside",
        () => hasViolation(outside, "type", "$input.nodes[9].position"),
      ],
      [
        "outsideAlone",
        () => outside.success === false && outside.violations.length === 1,
      ],
    ]), { space: true, element: true, outside: true, outsideAlone: true }, "a node must name a real space and element, and stand inside that space");

  const state: IAutoMovieValidation = refuse(
    withNode(
      withNode(
        clean,
        "bath-valve",
        (entry: IAutoMovieServiceNode): IAutoMovieServiceNode => ({
          ...entry,
          state: { name: "   ", opening: 1.5 },
        }),
      ),
      "ahu",
      (entry: IAutoMovieServiceNode): IAutoMovieServiceNode => ({
        ...entry,
        maintenance: {
          min: { x: 0, y: 0, z: 0 },
          max: { x: 0, y: 1, z: 1 },
        },
      }),
    ),
  );
  assert.deepEqual(namedFacts([
      ["name", () => hasViolation(state, "type", "$input.nodes[8].state.name")],
      [
        "opening",
        () => hasViolation(state, "range", "$input.nodes[8].state.opening"),
      ],
      [
        "collapsed",
        () => hasViolation(state, "range", "$input.nodes[5].maintenance.max.x"),
      ],
    ]), { name: true, opening: true, collapsed: true }, "operating state and access volumes are range-checked");

  const numbers: IAutoMovieValidation = refuse(
    withPort(
      clean,
      "basin-cold",
      (entry: IAutoMovieServicePort): IAutoMovieServicePort => ({
        ...entry,
        demand: -1,
        section: 0,
      }),
    ),
  );
  assert.deepEqual(namedFacts([
      [
        "demand",
        () => hasViolation(numbers, "range", "$input.nodes[9].ports[0].demand"),
      ],
      [
        "section",
        () =>
          hasViolation(numbers, "range", "$input.nodes[9].ports[0].section"),
      ],
    ]), {
      demand: true,
      section: true,
    }, "negative numbers are refused wherever a real one is required");

  const orphanPort: IAutoMovieValidation = refuse(
    withPort(
      clean,
      "basin-cold",
      (entry: IAutoMovieServicePort): IAutoMovieServicePort => ({
        ...entry,
        system: "steam",
      }),
    ),
  );
  const sleeveShape: IAutoMovieValidation = refuse({
    ...clean,
    penetrations: clean.penetrations.map(
      (
        entry: IAutoMovieServicePenetration,
        index: number,
      ): IAutoMovieServicePenetration =>
        index === 2 ? { ...entry, radius: 0 } : entry,
    ),
  });
  assert.deepEqual(namedFacts([
      [
        "portSystem",
        () =>
          hasViolation(orphanPort, "type", "$input.nodes[9].ports[0].system"),
      ],
      [
        "sleeveRadius",
        () =>
          hasViolation(sleeveShape, "range", "$input.penetrations[2].radius"),
      ],
    ]), {
      portSystem: true,
      sleeveRadius: true,
    }, "a port on no system and a shapeless sleeve");
}
