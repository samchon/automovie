import { nclose } from "@automovie/config";
import { AutoMovieCoreGarmentSeams, AutoMovieCoreGarmentSurface } from "@automovie/core";
import type { IAutoMovieGarmentSeam } from "@automovie/interface";
import assert from "node:assert/strict";
import { it } from "vitest";

import { AutoMovieArchetypePattern as Pattern } from "../../garment";

it("walks a redrafted two-panel cut through sewing and draw chart expansion", () => {
  const block: Pattern.IBlock = {id:"front",waist:0.36,ease:0.02,hem:0.6,
    length:0.5,grain:{x:0,y:1},allowance:0.01};
  const draft = Pattern.draft([block,{...block,id:"back"}]);
  assert.ok(draft.success);
  const seams: IAutoMovieGarmentSeam[] = ["left","right"].map((edge: string): IAutoMovieGarmentSeam =>
    ({id:edge,a:[{panel:"front",edge,from:0,to:1}],b:[{panel:"back",edge:edge==="left"?"right":"left",from:1,to:0}]}));
  const sewn = AutoMovieCoreGarmentSeams.compile(draft.value.pattern,seams,0.2);
  if (!sewn.success) assert.fail(JSON.stringify(sewn.errors));
  const topology = sewn.value;
  assert.ok(nclose(topology.masses.reduce((sum,m)=>sum+m,0),0.098,1e-12));
  assert.equal(topology.rims.length,2);
  const draw = AutoMovieCoreGarmentSurface.prepare("performer/skirt",topology);
  assert.ok(draw.success);
  assert.ok(topology.particles.length > topology.masses.length);
  const invalid = Pattern.draft([{...block,ease:-0.4}]);
  assert.ok(!invalid.success && invalid.value === null);
});
