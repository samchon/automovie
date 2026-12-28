import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeDeskMonitor as Monitor } from "./AutoMovieArchetypeDeskMonitor";

/** Height of the middle of the panels, metres. */
const MIDDLE: number = 0.292;

// The base is deeper than the panel stands out.
test.each([
  ["single", 5, 0.55, 0.2],
  ["dualStand", 9, 1.12, 0.26],
] as const)("stands a monitor of kind %s on its base", (kind, kg, width, depth) =>
  assertObjectPart(Monitor.part({ kind }), { kg, size: [width, 0.457, depth] }));

test("raises and nods both screens of a monitor and presses one button", () =>
  readObjects({ monitor: Monitor.part({ kind: "dualStand" }) }, ({ site }) => {
    // The glass ends 23.75 mm before the panel's back, which hangs 50 mm before the column.
    const z: number = 0.07375;
    for (const [name, x] of [["face", 0.285], ["secondFace", -0.285]] as const) {
      assertTriple(site("monitor", name).at, [x, MIDDLE, z], `${name} at rest`);
      assertTriple(
        site("monitor", name, { height: 0.1 }).at,
        [x, MIDDLE + 0.1, z],
        `${name} raised`,
      );
      for (const [degrees, sine, cosine] of [
        [5, 0.08715574274765817, 0.9961946980917455],
        [-20, -0.3420201433256687, 0.9396926207859084],
      ] as const) {
        const nodded = site("monitor", name, { tilt: degrees });
        assertTriple(nodded.at, [x, MIDDLE - z * sine, z * cosine], `${name} at ${degrees}`);
        assertTriple(nodded.out, [0, -sine, cosine], `${name} looks at ${degrees}`);
      }
    }
    const pressed = { powerButton: 0.001 };
    assertTriple(site("monitor", "powerButton").at, [0.4775, 0.121, 0.0625], "button at rest");
    assertTriple(
      site("monitor", "powerButton", pressed).at,
      [0.4775, 0.122, 0.0625],
      "button pressed up",
    );
    assertTriple(
      site("monitor", "secondPowerButton", pressed).at,
      [-0.0925, 0.121, 0.0625],
      "the other button stays",
    );
    const support = site("monitor", "baseSupport", { height: 0.1, tilt: 5 });
    assertTriple(support.at, [0, 0, 0], "the base stays");
    assertTriple(support.out, [0, -1, 0], "the base looks to the desk");
  }));

test("turns the socket of a monitor with its panel, where a cord is fixed", () =>
  readObjects({ monitor: Monitor.part() }, ({ port }) => {
    const rest = port("monitor", "powerInlet");
    assertTriple(rest.at, [0, 0.193, 0.05], "socket");
    assertTriple(rest.out, [0, 0, -1], "the cord leaves to the back");
    assertTriple(
      port("monitor", "powerInlet", { height: 0.1 }).at,
      [0, 0.293, 0.05],
      "socket raised",
    );
  }));

test("counts the panels of a monitor from the right", () =>
  readObjects({ monitor: Monitor.part({ kind: "dualStand", panels: 3 }) }, ({ site }) => {
    for (const [name, x] of [["face", 0.57], ["secondFace", 0], ["face3", -0.57]] as const)
      assertTriple(site("monitor", name).at, [x, MIDDLE, 0.07375], name);
  }));
