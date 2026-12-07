import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { AutoMovieServiceDiscipline, AutoMovieServiceMedium, AutoMovieServiceUnit, IAutoMovieBuiltEnvironment, IAutoMovieConstraintViolation, IAutoMovieServiceNetwork, IAutoMovieServiceNode, IAutoMovieServicePort, IAutoMovieServiceSystem, IAutoMovieValidation, type IAutoMovieViolationAppendSink } from "@automovie/interface";
import { describe, test } from "vitest";
import { hasViolation } from "../internal/test/archetypes/hasViolation";
import { namedFacts } from "../internal/test/archetypes/namedFacts";
import { violationCount } from "../internal/test/archetypes/violationCount";
import { assertServiceNetworkSpatialDefects } from "../internal/test/engine/assertServiceNetworkSpatialDefects";
import { node } from "../internal/test/engine/serviceFixturesInternal/node";
import { port } from "../internal/test/engine/serviceFixturesInternal/port";
import { segment } from "../internal/test/engine/serviceFixturesInternal/segment";
import { serviceEnvironment } from "../internal/test/engine/serviceFixturesInternal/serviceEnvironment";
import { serviceNetwork } from "../internal/test/engine/serviceFixturesInternal/serviceNetwork";
import { sleeve } from "../internal/test/engine/serviceFixturesInternal/sleeve";
import { system } from "../internal/test/engine/serviceFixturesInternal/system";
import { withNode } from "../internal/test/engine/serviceFixturesInternal/withNode";
import { withPort } from "../internal/test/engine/serviceFixturesInternal/withPort";
import { withSystem } from "../internal/test/engine/serviceFixturesInternal/withSystem";
import { AutoMovieEngineService } from "./AutoMovieEngineService";

const environment: IAutoMovieBuiltEnvironment = serviceEnvironment();

function refuse(
  network: IAutoMovieServiceNetwork = serviceNetwork(),
): IAutoMovieValidation {
  return AutoMovieEngineService.validateServiceNetwork({
    network,
    environment,
  });
}

describe("AutoMovieEngineService network defects", (): void => {
  /**
   * Selected header, identity, load and spatial defects report their owning field
   * rather than an unrelated network property.
   *
   * Cases alter the shared bathhouse design, sometimes changing several fields
   * together. Selected exact counts distinguish secondary accusations from the
   * intended findings; the topology test owns clean-network admission.
   *
   * Dangling and unreachable are deliberately different findings. A port nothing
   * joins is a stub the author forgot to run; a node the root cannot get to is a
   * branch that was run and then orphaned. Reporting either as the other would
   * point at the wrong end of the mistake.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Runs actual network validation and directional load measurement over selected header, identity, medium/unit, stub, capacity, root, spatial, operating-state and numeric defects; kind/path, selected exact counts and overshoots expose missing or unrelated findings.
   * @evidence contracts/development/testing.md#independent-expectations Authored graph references and schema tables supply diagnostic paths; inlet .0002, waste outlet .001 and capacities .01/.0005 yield independent load/overshoot expectations through nclose. Presence-only assertions permit additional findings where no count is asserted.
   *
   * Scenarios:
   *
   * 1. The record's own header is checked: the environment it claims to serve.
   * 2. Identity is enforced separately for systems, nodes, ports, runs and sleeves,
   *    with ports unique across the whole network rather than per node.
   * 3. A zero system capacity is refused at its system.
   * 4. A discipline refuses a medium it does not carry, and a medium refuses a unit
   *    it is not measured in — at the system, and again at every port repeating
   *    it.
   * 5. The two disciplines the bathhouse itself does not carry answer to the same
   *    table: a data circuit is legal as a bit rate and refused as a control
   *    signal, and a control circuit is the mirror of it.
   * 6. A port carrying the wrong medium or the wrong unit is caught on its own, with
   *    the system left alone.
   * 7. A port no run joins is refused as a stub, and nothing else is.
   * 8. Declared demand beyond declared capacity is refused with the measured
   *    overshoot.
   * 9. A system is loaded at the end facing away from its root, so a drainage stack
   *    is measured by what discharges into it rather than by the zero a
   *    supply-shaped reading would hand it.
   * 10. A port standing outside the logical space its own node stands in is refused,
   *     without accusing the node that did stand in it.
   * 11. Deleting one branch produces exactly the three findings it causes: two stubs
   *     and one orphan.
   * 12. A root is refused when it does not resolve, when it carries no port on its
   *     own system, when a supply is rooted where the medium only arrives, and
   *     when a drain is rooted where it only leaves.
   * 13. A node is refused when its space does not resolve, when its element does not,
   *     and when it stands outside the space it claims.
   * 14. Operating state and access volumes are range-checked: a blank state name, an
   *     opening past 1 and a collapsed envelope.
   * 15. Negative or zero numbers are refused wherever a demand or a section is
   *     required.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Exercises malformed service headers, IDs, units, roots, capacities, placement and operating states. Checks path-specific findings and supply or drainage load after changing eligible demand or dropping a branch.
   */
  test("selected header, identity, load and spatial defects report their owning field rather than an unrelated network property", (): void => {
    const clean: IAutoMovieServiceNetwork = serviceNetwork();

    const header: IAutoMovieValidation = refuse({
      ...clean,
      environment: "somewhere-else",
    });
    assert.deepEqual(namedFacts([
        ["environment", () => hasViolation(header, "type", "$input.environment")],
      ]), { environment: true }, "the record's own header is checked before anything it cites");

    const identity: IAutoMovieValidation = refuse({
      ...clean,
      systems: [...clean.systems, system({ id: "cold" })],
      nodes: [
        ...clean.nodes.map(
          (entry: IAutoMovieServiceNode): IAutoMovieServiceNode =>
            entry.id === "floor-gully"
              ? {
                  ...entry,
                  ports: [
                    ...entry.ports,
                    port({
                      id: "basin-cold",
                      system: "cold",
                      position: { x: 2.5, y: 0.1, z: 3 },
                    }),
                  ],
                }
              : entry,
        ),
        node({ id: "basin", position: { x: 1, y: 1, z: 1 } }),
      ],
      segments: [...clean.segments, segment({ id: "cold-run" })],
      penetrations: [...clean.penetrations, sleeve({ id: "cold-bath-hall" })],
    });
    assert.deepEqual(namedFacts([
        ["system", () => hasViolation(identity, "type", "$input.systems[7].id")],
        ["node", () => hasViolation(identity, "type", "$input.nodes[14].id")],

        [
          "port",
          () => hasViolation(identity, "type", "$input.nodes[11].ports[1].id"),
        ],
        [
          "segment",
          () => hasViolation(identity, "type", "$input.segments[10].id"),
        ],
        [
          "penetration",
          () => hasViolation(identity, "type", "$input.penetrations[13].id"),
        ],
      ]), {
        system: true,
        node: true,
        port: true,
        segment: true,
        penetration: true,
      }, "identity is enforced per record kind, and per network for ports");

    const vocabulary: IAutoMovieValidation = refuse(
      withSystem(
        clean,
        "cold",
        (entry: IAutoMovieServiceSystem): IAutoMovieServiceSystem => ({
          ...entry,
          capacity: 0,
        }),
      ),
    );
    assert.deepEqual(namedFacts([
        [
          "capacity",
          () => hasViolation(vocabulary, "range", "$input.systems[0].capacity"),
        ],
      ]), {
        capacity: true,
      }, "a zero capacity is refused at its system");

    const mismatch: IAutoMovieValidation = refuse(
      withSystem(
        clean,
        "cold",
        (entry: IAutoMovieServiceSystem): IAutoMovieServiceSystem => ({
          ...entry,
          medium: "supply-air",
          unit: "watt",
        }),
      ),
    );
    const wrongUnit: IAutoMovieValidation = refuse(
      withSystem(
        clean,
        "lighting",
        (entry: IAutoMovieServiceSystem): IAutoMovieServiceSystem => ({
          ...entry,
          unit: "bit-per-second",
        }),
      ),
    );
    assert.deepEqual(namedFacts([
        [
          "disciplineMedium",
          () => hasViolation(mismatch, "type", "$input.systems[0].medium"),
        ],
        [
          "portMedium",
          () => hasViolation(mismatch, "type", "$input.nodes[9].ports[0].medium"),
        ],
        [
          "mediumUnit",
          () => hasViolation(wrongUnit, "type", "$input.systems[4].unit"),
        ],
        [
          "portUnit",
          () => hasViolation(wrongUnit, "type", "$input.nodes[13].ports[0].unit"),
        ],
      ]), {
        disciplineMedium: true,
        portMedium: true,
        mediumUnit: true,
        portUnit: true,
      }, "a discipline refuses a medium, a medium refuses a unit, and ports repeat both");

    function circuit(
      discipline: AutoMovieServiceDiscipline,
      medium: AutoMovieServiceMedium,
      unit: AutoMovieServiceUnit,
    ): IAutoMovieValidation {
      return refuse(
        withPort(
          withPort(
            withSystem(
              clean,
              "lighting",
              (entry: IAutoMovieServiceSystem): IAutoMovieServiceSystem => ({
                ...entry,
                discipline,
                medium,
                unit,
              }),
            ),
            "panel-out",
            (entry: IAutoMovieServicePort): IAutoMovieServicePort => ({
              ...entry,
              medium,
              unit,
            }),
          ),
          "bath-light-in",
          (entry: IAutoMovieServicePort): IAutoMovieServicePort => ({
            ...entry,
            medium,
            unit,
          }),
        ),
      );
    }
    assert.deepEqual(namedFacts([
        [
          "dataCarriesABitRate",
          () => circuit("data", "data-signal", "bit-per-second").success === true,
        ],
        [
          "controlCarriesADimensionlessSignal",
          () =>
            circuit("control", "control-signal", "dimensionless").success ===
            true,
        ],
        [
          "dataRefusesAControlSignal",
          () => {
            const wrong: IAutoMovieValidation = circuit(
              "data",
              "control-signal",
              "dimensionless",
            );
            return (
              hasViolation(wrong, "type", "$input.systems[4].medium") &&
              violationCount(wrong) === 1
            );
          },
        ],
        [
          "controlRefusesABitRate",
          () => {
            const wrong: IAutoMovieValidation = circuit(
              "control",
              "control-signal",
              "bit-per-second",
            );
            return (
              hasViolation(wrong, "type", "$input.systems[4].unit") &&
              violationCount(wrong) === 1
            );
          },
        ],
      ]), {
        dataCarriesABitRate: true,
        controlCarriesADimensionlessSignal: true,
        dataRefusesAControlSignal: true,
        controlRefusesABitRate: true,
      }, "the two disciplines this building never carries answer to the same table");

    const portMedium: IAutoMovieValidation = refuse(
      withPort(
        clean,
        "basin-cold",
        (entry: IAutoMovieServicePort): IAutoMovieServicePort => ({
          ...entry,
          medium: "hot-water",
        }),
      ),
    );
    const portUnit: IAutoMovieValidation = refuse(
      withPort(
        clean,
        "basin-cold",
        (entry: IAutoMovieServicePort): IAutoMovieServicePort => ({
          ...entry,
          unit: "watt",
        }),
      ),
    );
    assert.deepEqual(namedFacts([
        [
          "medium",
          () =>
            hasViolation(portMedium, "type", "$input.nodes[9].ports[0].medium") &&
            portMedium.success === false &&
            portMedium.violations.length === 1,
        ],
        [
          "unit",
          () =>
            hasViolation(portUnit, "type", "$input.nodes[9].ports[0].unit") &&
            portUnit.success === false &&
            portUnit.violations.length === 1,
        ],
      ]), { medium: true, unit: true }, "one port disagreeing with its system is caught without accusing the system");

    const stub: IAutoMovieValidation = refuse(
      withNode(
        clean,
        "bath-valve",
        (entry: IAutoMovieServiceNode): IAutoMovieServiceNode => ({
          ...entry,
          ports: [
            ...entry.ports,
            port({
              id: "bath-valve-drain",
              system: "cold",
              direction: "out",
              position: { x: 3.5, y: 2.5, z: 1 },
            }),
          ],
        }),
      ),
    );
    assert.deepEqual(namedFacts([
        ["stub", () => hasViolation(stub, "type", "$input.nodes[8].ports[2]")],
        ["alone", () => stub.success === false && stub.violations.length === 1],
      ]), { stub: true, alone: true }, "a port no run joins is a stub, and the only finding");

    const overloadedNetwork: IAutoMovieServiceNetwork = withPort(
      clean,
      "basin-cold",
      (entry: IAutoMovieServicePort): IAutoMovieServicePort => ({
        ...entry,
        demand: 0.02,
      }),
    );
    const overloaded: IAutoMovieValidation = refuse(overloadedNetwork);
    assert.deepEqual(namedFacts([
        [
          "reported",
          () => hasViolation(overloaded, "range", "$input.systems[0].capacity"),
        ],
        [
          "overshoot",
          () =>
            overloaded.success === false &&
            overloaded.violations.some(
              (item: IAutoMovieConstraintViolation): boolean =>
                nclose(item.overshoot ?? -1, 0.01, 1e-12),
            ),
        ],
        [
          "alone",
          () =>
            overloaded.success === false && overloaded.violations.length === 1,
        ],
      ]), { reported: true, overshoot: true, alone: true }, "declared demand beyond declared capacity is refused with its overshoot");

    const appended: IAutoMovieConstraintViolation[] = [];
    const sink: IAutoMovieViolationAppendSink = {
      push(kind, path, expected, value, overshoot, severity = "error"): void {
        appended.push({
          kind,
          path,
          expected,
          value,
          severity,
          ...(overshoot === undefined ? {} : { overshoot }),
        });
      },
    };
    AutoMovieEngineService.appendServiceNetworkCapacity(
      overloadedNetwork,
      "$service",
      sink,
    );
    AutoMovieEngineService.appendServiceNetworkInterference(
      clean,
      "$service",
      sink,
    );
    AutoMovieEngineService.appendServiceSleeveOnFace(
      environment,
      clean.penetrations[0]!,
      "$service.penetrations[0]",
      sink,
    );
    const firstAppend: IAutoMovieConstraintViolation | undefined = appended[0];
    assert.ok(appended.length === 1 &&
        firstAppend?.kind === "range" &&
        firstAppend.path === "$service.systems[0].capacity" &&
        nclose(firstAppend.overshoot ?? -1, 0.01, 1e-12), "the public service append operations only need a caller's push method");

    assertServiceNetworkSpatialDefects(clean, refuse);
  });
});
