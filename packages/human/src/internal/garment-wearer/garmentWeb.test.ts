import { AutoMovieArchetypeUnderwear as Underwear } from "@automovie/archetypes";
import assert from "node:assert/strict";
import { it } from "vitest";

import { AutoMovieHumanGarmentWearer as Wearer } from "../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { prepareHumanGarmentTube } from "../test/skin-rig/prepareHumanGarmentTube";

it("verifies both final sports layers without a hair edit and refuses stale or incomplete results", () => {
  const skin = prepareHumanGarmentTube();
  const binding = Wearer.prepare(skin);
  assert.ok(binding.success);
  const wearer = binding.value.neutral;
  const input: Underwear.IPresentation = {
    revision:"r1",current:()=>"r1",wearer,positions:wearer.positions,
  };
  const result = Underwear.verifyPresentation(input);
  assert.ok(result.success && result.value.report.success);
  assert.equal(result.value.layers.length,2);
  const choices = {top:"bra",bottom:"briefs",color:"#183046"} as const;
  for (const underwear of [{...choices,top:"none"},{...choices,bottom:"none"},{...choices,color:"red"}] as const) {
    const blocked = Underwear.verifyPresentation({...input,underwear});
    assert.ok(!blocked.success && blocked.value === null);
  }
  let reads: number = 0;
  const stale = Underwear.verifyPresentation({...input,underwear:choices,current:()=>++reads===1?"r1":"r2"});
  assert.ok(!stale.success && stale.value === null);
  assert.equal(stale.errors[0]!.path,"revision");
});
