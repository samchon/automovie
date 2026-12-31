import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePackingTools } from "./AutoMovieArchetypePackingTools";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("packing tools declare their kinds with controls and contacts", () => {
  const cutter = readPartProducts(compiler, AutoMovieArchetypePackingTools.part({ kind: "boxCutter" }));
  assert.deepEqual(cutter.errors, []);
  assert.ok(cutter.weight !== null && Math.abs(cutter.weight.mass - 0.09) < 1e-9 && cutter.controls !== null);
  assert.ok(typeof cutter.controls.bladeSlider === "number");
  assert.deepEqual([...(cutter.sites ?? [])].map(({ id }) => id).sort(), ["bladeSliderPush", "grip", "tip"]);
  const dispenser = readPartProducts(compiler, AutoMovieArchetypePackingTools.part({ kind: "packingTapeDispenser" }));
  assert.deepEqual(dispenser.errors, []);
  assert.ok(dispenser.weight !== null && Math.abs(dispenser.weight.mass - 0.55) < 1e-9 && dispenser.controls !== null);
  assert.ok(["roller", "tapeRoll", "unwound"].every((id) => typeof dispenser.controls![id] === "number"));
  assert.deepEqual([...(dispenser.sites ?? [])].map(({ id }) => id).sort(), ["cutterEdge", "grip", "tapeLead"]);
});

test("packing tools report faulty dimensions", () => {
  const faulty = readPartProducts(compiler, AutoMovieArchetypePackingTools.part({ kind: "boxCutter", bodyLength: -0.1 }));
  assert.ok(faulty.errors.length > 0, "negative body length reports a finding");
});

test("packing tools wire slider, rolls and tape unwinding depletion coupling", () => {
  const cutter = AutoMovieArchetypePackingTools.part({ kind: "boxCutter" });
  assert.ok(cutter.controls && "joint" in cutter.controls.bladeSlider!);
  assert.equal(cutter.joins.blade?.type, "slide");
  const dispenser = AutoMovieArchetypePackingTools.part({ kind: "packingTapeDispenser" });
  assert.ok(dispenser.controls && "joint" in dispenser.controls.roller! && "joint" in dispenser.controls.tapeRoll!);
  assert.ok(dispenser.controls.unwound && "channel" in dispenser.controls.unwound);
  assert.equal(dispenser.joins.roller?.type, "hinge");
  assert.ok(
    (dispenser.rig?.couplings ?? []).some(
      (entry) =>
        entry.id === "unwoundLoss" &&
        entry.type === "formula" &&
        entry.leader.of === "tapeRoll" &&
        entry.follower.of === "unwound" &&
        typeof entry.value === "object" &&
        "type" in entry.value &&
        entry.value.type === "winding",
    ),
  );
  const roll = dispenser.uses.roll?.part;
  assert.ok(roll && typeof roll === "object" && "type" in roll && roll.type === "leaf");
  assert.equal(roll.form?.control, "unwound");
  assert.deepEqual(roll.form?.follows, { solid: true, ports: true, mass: "kept" });
  assert.equal(roll.form?.rows.length, 2);
});
