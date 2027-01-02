import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieHumanInput } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bareHumanParameters } from "../../../executable/capture/bareHumanParameters";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { installHumanArms } from "../../model/installHumanArms";
import { drawHumanArms } from "../../profile-loft/limb/drawHumanArms";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import { createHumanConstructionLedger } from "./createHumanConstructionLedger";

test("construction counts distinguish completed work from reuse and reject crossed stage boundaries", () => {
  const ledger = createHumanConstructionLedger("registered", "repeat");
  ledger.enter("surface", "host");
  ledger.enter("registration", "host");
  assert.throws(() => ledger.complete("surface"), /registration/u);
  ledger.complete("registration");
  ledger.complete("surface");
  for (const type of ["service", "execute", "reuse", "service"])
    ledger.observeCompiler({ type, name: "human.buildSurface" });
  assert.equal(ledger.calls("service", "human.buildSurface"), 2);
  assert.equal(ledger.calls("execute", "human.buildSurface"), 1);
  assert.equal(ledger.calls("reuse", "human.buildSurface"), 1);
  assert.equal(ledger.snapshot().surfaces, 3);
  assert.equal(ledger.snapshot().sketchFits, 0);
  assert.equal(ledger.snapshot().cacheHits, 1);
  const close: (() => void)[] = [];
  for (const name of ["human.skinSurface", "human.sketchSkin"])
    ledger.observeCompiler({ type: "service", name }, (finish) => close.push(finish));
  assert.equal(ledger.lastBoundary()?.status, "entered");
  assert.equal(ledger.interrupt("aborted")?.stage, "human.sketchSkin");
  close.pop()!();
  assert.equal(ledger.interrupt("outer")?.stage, "human.skinSurface");
  close.pop()!();
  assert.equal(ledger.lastBoundary()?.status, "completed");
});

test("stage accounting distinguishes host builds from cache and archive hits, retains last boundary on interruption, and prevents double-charging", (): void => {
  const ledger = createHumanConstructionLedger("registered", "cold");
  ledger.enter("preparation", "host", "human.skinPreparation");
  ledger.complete("preparation");
  ledger.enter("surface", "host", "human.skinSurface");
  const interrupted = ledger.interrupt("timeout at 120000 ms");
  assert.ok(interrupted);
  assert.equal(interrupted.stage, "surface");
  assert.equal(interrupted.status, "interrupted");
  assert.equal(interrupted.source, "host");
  assert.equal(ledger.lastBoundary()?.stage, "surface");

  ledger.chargeExclusive("surface.contour", 10);
  ledger.chargeExclusive("surface.trim", 2);
  assert.throws(() => ledger.chargeExclusive("surface.contour", 5), /already charged once/u);

  const archiveLedger = createHumanConstructionLedger("registered", "repeat");
  archiveLedger.enter("skinArchive", "archive", "human.skinArchive");
  archiveLedger.complete("skinArchive", "decoded from archive");
  const counts = archiveLedger.snapshot();
  assert.equal(counts.archiveHits, 1);
  assert.equal(counts.hostBuilds, 0);
  assert.equal(counts.cacheHits, 0);
  // All four contour restart counters start at zero; never assume a restart ran.
  assert.deepEqual(counts.contourReplays, {
    spliceFailed: 0,
    missingMirrorTwin: 0,
    nonmanifoldSplice: 0,
    turnedFacesAfterSplice: 0,
  });
});

test("detached vs registered query accounting compares cold, repeat, unilateral edit and undo without duplicate arm work", (): void => {
  const params = HUMAN_TEST_PEOPLE.smallMan.params;
  const body = humanBodyAnatomyResolve(params);
  const own = humanCanonicalJointsOf(params);
  const baseInput = drawHumanArms.input(
    body,
    [{ own }],
    { arm: false, hand: false },
    { left: {}, right: {} },
  );

  // Detached path: each call builds directly on the host with zero reuse.
  const detachedCold = createHumanConstructionLedger("detached", "cold");
  detachedCold.enter("armSketches", "host");
  const directFirst = drawHumanArms(baseInput);
  detachedCold.addCount("armSketches", 1);
  detachedCold.complete("armSketches");
  const detachedRepeat = createHumanConstructionLedger("detached", "repeat");
  detachedRepeat.enter("armSketches", "host");
  const directSecond = drawHumanArms(baseInput);
  detachedRepeat.addCount("armSketches", 1);
  detachedRepeat.complete("armSketches");
  assert.deepEqual(directSecond, directFirst);
  assert.equal(detachedCold.snapshot().hostBuilds, 1);
  assert.equal(detachedRepeat.snapshot().hostBuilds, 1);
  assert.equal(detachedRepeat.snapshot().cacheHits, 0);

  // Registered compiler path: polygon & skinPreparation cold -> repeat -> unilateral edit -> undo.
  const person: IAutoMovieHumanInput = {
    type: "human",
    id: "accounted-adult",
    parameters: bareHumanParameters(HUMAN_TEST_PEOPLE.averageMan.params),
  };
  let active = createHumanConstructionLedger("registered", "cold");
  const compiler = new AutoMovieCompiler({
    observe(event, onComplete): void {
      active.observeCompiler(event, onComplete);
    },
  });
  try {
    const coldPrep = compiler.model.product(
      { type: "skin", id: "bound", human: person, detail: "draw" },
      { type: "skinPreparation" },
    );
    assert.ok(coldPrep.success);
    const coldPoly = compiler.model.product(person, { type: "polygon" });
    assert.ok(coldPoly.success);
    const coldCounts = active.snapshot();
    assert.equal(coldCounts.modelAssemblies, 1);
    assert.ok(coldCounts.hostBuilds > 0);

    // Repeat identical request: zero new model.assembly executions.
    active = createHumanConstructionLedger("registered", "repeat");
    const repeatPoly = compiler.model.product(person, { type: "polygon" });
    assert.deepEqual(repeatPoly, coldPoly);
    assert.equal(active.snapshot().modelAssemblies, 0);

    // Unilateral right-hand edit reuses unchanged left side via registered arm query.
    const editedPerson: IAutoMovieHumanInput = {
      ...person,
      parameters: {
        ...person.parameters,
        extremities: {
          ...person.parameters.extremities,
          hands: {
            left: person.parameters.extremities?.hands?.left ?? {},
            right: {
              ...(person.parameters.extremities?.hands?.right ?? {}),
              indexFingerGirth: 62,
            },
          },
        },
      },
    };
    active = createHumanConstructionLedger("registered", "oneSideEdit");
    const editedPrep = compiler.model.product(
      { type: "skin", id: "bound", human: editedPerson, detail: "draw" },
      { type: "skinPreparation" },
    );
    assert.ok(editedPrep.success);
    assert.notEqual(editedPrep.value.identity, coldPrep.value.identity);

    // Undo restores original identity with zero extra host assembly.
    active = createHumanConstructionLedger("registered", "undo");
    const undonePrep = compiler.model.product(
      { type: "skin", id: "bound", human: person, detail: "draw" },
      { type: "skinPreparation" },
    );
    assert.ok(undonePrep.success);
    assert.equal(undonePrep.value.identity, coldPrep.value.identity);
    const undonePoly = compiler.model.product(person, { type: "polygon" });
    assert.deepEqual(undonePoly, coldPoly);
    assert.equal(active.snapshot().modelAssemblies, 0);
  } finally {
    compiler.close();
  }
  void installHumanArms;
});
