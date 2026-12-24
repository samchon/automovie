import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypePlyoBox } from "./AutoMovieArchetypePlyoBox";

const location = { file: "src/models/gym/AutoMovieArchetypePlyoBox.test.ts", line: 12, column: 18 };
/** An author's own low, wide step of thick boards. */
const step = { kind: "wood", height: 0.22, width: 1.1, depth: 0.4, mass: 14, board: 0.03 } as const;

describe("AutoMovieArchetypePlyoBox", (): void => {
  test("stands a box of any size on the floor with its whole top to jump to", (): void => {
    for (const params of [GYM_INPUTS.plyo, step]) {
      const { model, reader, site, affordance } = prepareArchetype(AutoMovieArchetypePlyoBox.create({ location, ...params }));
      assertNear(archetypeExtent(reader, "y").low, 0, "floor");
      assertNear(archetypeExtent(reader, "y").size, params.height, "height");
      assertNear(archetypeExtent(reader, "x").size, params.width, "width");
      assertNear(archetypeExtent(reader, "z").size, params.depth, "depth");
      assertNear(site("surface").y, params.height, "top");
      assertNear(affordance("surface").width!, params.width, "top width");
      assertNear(affordance("surface").depth!, params.depth, "top depth");
      assertNear(model.properties!.mass, params.mass, "mass");
    }
  });

  test("closes the box by a lid and a bottom of one board each between its sides", (): void => {
    const { reader } = prepareArchetype(AutoMovieArchetypePlyoBox.create({ location, ...step }));
    for (const [id, low] of [["lid", step.height - step.board], ["bottom", 0]] as const) {
      const panel = archetypeExtent(reader, "y", [id]);
      assertNear(panel.low, low, id);
      assertNear(panel.size, step.board, `${id} board`);
      assertNear(archetypeExtent(reader, "x", [id]).size, step.width - 2 * step.board, `${id} between the sides`);
      assertNear(archetypeExtent(reader, "z", [id]).size, step.depth - 2 * step.board, `${id} between the ends`);
    }
  });

  test("turns more heavily with thin boards, whose weight lies further out", (): void => {
    const turn = (board: number): number => {
      const inertia = prepareArchetype(AutoMovieArchetypePlyoBox.create({
        location, ...GYM_INPUTS.plyo, board,
      })).model.properties!.inertia;
      return inertia.xx + inertia.yy + inertia.zz;
    };
    assert.ok(turn(0.012) > turn(0.1));
  });

  test("refuses boards that fill the box and a box without a height", (): void => {
    assertArchetypeRefused(AutoMovieArchetypePlyoBox.create({ location, ...step, board: 0.12 }), /leave the box hollow/);
    assertArchetypeRefused(AutoMovieArchetypePlyoBox.create({ location, ...step, height: 0 }), /height to jump to/);
  });
});
