import assert from "node:assert/strict";
import { test } from "vitest";

import { partPort } from "../../../internal/part-templates/partPort";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeRobotArm } from "./AutoMovieArchetypeRobotArm";

test("closes a robot's fingers equally through wrist travel on a turned bench", () => {
  const size = {
    ...AutoMovieArchetypeRobotArm.REFERENCE, shoulderHeight: 0.5, upperArm: 0.7, forearm: 0.6,
    hand: 0.22, fingerLength: 0.09, handDiameter: 0.09, gripperHeight: 0.036,
    forearmDiameter: 0.085, wristLength: 0.07, waistTurn: 145, mass: 95,
  };
  const colors = { links: "#380154", joints: "#248590", fingers: "#973245" };
  const arm = prepareArchetype(AutoMovieArchetypeRobotArm.create({ ...size, id: "picker", colors }, 7));
  assert.equal(arm.model.id, "picker");
  for (const color of Object.values(colors))
    assert.ok(arm.model.materials.some(({ baseColor }) => baseColor.hex === color));
  assertNear(Object.values(arm.model.masses).reduce((a, b) => a + b, 0), 95, "installed mass");
  assertNear(arm.affordance("waist").travel!, 145, "turn limit");
  assertNear(arm.affordance("leftFinger").travel!, 0.045, "half opening");
  const mount = partPort([2, 0.3, -1], "support", [0, Math.SQRT1_2, 0, Math.SQRT1_2]);
  const bench = AutoMovieArchetypePart.assemble({
    base: "table",
    uses: { table: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ mount })), arm: AutoMovieArchetypePart.use(AutoMovieArchetypeRobotArm.part(size)) },
    joins: { fixed: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("table", "mount"), AutoMovieArchetypePart.ref("arm", "base")) },
    ports: { grip: AutoMovieArchetypePart.ref("arm", "grip") },
    controls: {
      wrist: AutoMovieArchetypePart.ref("arm", "wrist"), roll: AutoMovieArchetypePart.ref("arm", "roll"),
      leftFinger: AutoMovieArchetypePart.ref("arm", "leftFinger"), rightFinger: AutoMovieArchetypePart.ref("arm", "rightFinger"),
    },
  });
  readPart(bench, (part) => {
    for (const leftFinger of [0, 0.0225, 0.045]) {
      assertNear(part.follows("rightFinger", "leftFinger", leftFinger), leftFinger, "jaw coupling");
      for (const wrist of [-45, 0, 90]) {
        const theta = wrist * Math.PI / 180;
        const y = 1.2 - 0.31 * Math.cos(theta);
        const z = 0.6 - 0.31 * Math.sin(theta);
        for (const roll of [0, 90]) {
          const state = { wrist: [wrist], roll: [roll], leftFinger: [leftFinger] };
          const gap = requireArchetypeFixture(arm.reader.read({
            type: "gap", state, from: ["leftJaw"], to: ["rightJaw"],
          }));
          assertNear(gap.metres, 0.09 - 2 * leftFinger, "opposed jaw faces");
          const at = arm.site("grip", state);
          assertTriple([at.x, at.y, at.z], [0, y, z], "free grip");
          const mounted = part.port("grip", { wrist, roll, leftFinger });
          assertTriple(mounted.at, [2 + z, 0.3 + y, -1], "mounted grip");
          assertTriple(mounted.out, [-Math.sin(theta), -Math.cos(theta), 0], "approach");
        }
      }
    }
  });
});
