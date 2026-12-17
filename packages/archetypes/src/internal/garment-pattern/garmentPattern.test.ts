import { nclose } from "@automovie/config";
import type { IAutoMovieGarmentPanel, IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { it } from "vitest";

import { AutoMovieArchetypePattern as Pattern } from "../../garment/AutoMovieArchetypePattern";

const front: Pattern.IBlock = {
  id: "front", waist: 0.336, ease: 0.008, length: 0.5, hem: 0.588,
  allowance: 0, grain: {x:0,y:1}, dart: {intake:0.044,depth:0.1},
};

it("retains both folds and edits one measured arc without grading the hem", () => {
  const back: Pattern.IBlock = {...front, id:"back", waist:0.368, hem:0.628, dart:{intake:0.052,depth:0.12}};
  const result = Pattern.draft([front, back]);
  assert.ok(result.success);
  const [a,b] = result.value.cuts;
  const width: number = a!.points[2]!.x - a!.points[3]!.x + b!.points[2]!.x - b!.points[3]!.x;
  assert.ok(nclose(width,0.816,1e-12));
  assert.ok(nclose(width-a!.intake-b!.intake,0.72,1e-12));
  assert.ok(nclose(a!.grossArea + b!.grossArea,0.508,1e-12));
  const edited = Pattern.draft([{...front, ease:0.018}, back]);
  assert.ok(edited.success);
  assert.ok(nclose(edited.value.cuts[0]!.grossArea-a!.grossArea,0.0025,1e-12));
  assert.ok(nclose(edited.value.cuts[0]!.intake,0.044,1e-12));
  assert.ok(nclose(edited.value.cuts[1]!.grossArea,0.264,1e-12));
});

it("subdivides a bowed quadratic and offsets a straight block independently", () => {
  for (const segments of [2,16,128]) {
    const points = Pattern.quadratic({x:0,y:0},{x:1,y:1},{x:2,y:0},segments);
    assert.ok(nclose(points[segments/2]!.y,0.5,1e-12));
    assert.ok(nclose(points[segments/2]!.x,1,1e-12));
  }
  const layout = Pattern.draft([{...front, hem:0.388, allowance:0.01}]);
  assert.ok(layout.success);
  assert.ok(nclose(layout.value.cuts[0]!.cutArea,0.408*0.52,1e-12));
});

it("locates crossings, a pinched cut and invalid marks by panel", () => {
  function panel(id:string, points:IAutoMovieVector2[], allowance:number): IAutoMovieGarmentPanel {
    return {id,grain:front.grain,edges:[{id:"loop",points,allowance,
      notches:id==="mark"?[{id:"bad",at:1.1}]:[]} ]};
  }
  const a: IAutoMovieVector2 = {x:0,y:0};
  const b: IAutoMovieVector2 = {x:1,y:0};
  const c: IAutoMovieVector2 = {x:1,y:1};
  const d: IAutoMovieVector2 = {x:0,y:1};
  const result = Pattern.validate({panels:[
    panel("cross",[a,c,b,d,a],0),
    panel("pinch",[a,b,c,{x:0.55,y:1},{x:0.55,y:0.5},{x:0.45,y:0.5},{x:0.45,y:1},d,a],0.06),
    panel("mark",[a,b,c,d,a],0),
  ]});
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(e=>e.path),["panels[cross].edges","panels[pinch].allowance","panels[mark].edges[loop].notches"]);
});
