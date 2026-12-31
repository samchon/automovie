import assert from "node:assert/strict";
import { test } from "vitest";

import * as root from "./index";
import { AutoMovieArchetypePart } from "./primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMeasure } from "./primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeLocalFrame } from "./primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "./primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFit } from "./primitives/physics/AutoMovieArchetypeFit";
import { AutoMovieArchetypeMatter } from "./primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeUnits } from "./primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeBar } from "./primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeCluster } from "./primitives/shapes/AutoMovieArchetypeCluster";
import { AutoMovieArchetypeSketch } from "./primitives/shapes/AutoMovieArchetypeSketch";
import { AutoMovieArchetypeCord } from "./primitives/media/AutoMovieArchetypeCord";
import { AutoMovieArchetypeFrame } from "./templates/mechanisms/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeHandrailBar } from "./templates/architecture/AutoMovieArchetypeHandrailBar";
import { AutoMovieArchetypeMirror } from "./templates/architecture/AutoMovieArchetypeMirror";
import { AutoMovieArchetypeRopeLine } from "./templates/props/AutoMovieArchetypeRopeLine";

test("the package entry exposes the migrated two-layer primitives", () => {
  assert.equal(root.AutoMovieArchetypePart, AutoMovieArchetypePart);
  assert.equal(root.AutoMovieArchetypeMeasure, AutoMovieArchetypeMeasure);
  assert.equal(root.AutoMovieArchetypeLocalFrame, AutoMovieArchetypeLocalFrame);
  assert.equal(root.AutoMovieArchetypeContact, AutoMovieArchetypeContact);
  assert.equal(root.AutoMovieArchetypeFit, AutoMovieArchetypeFit);
  assert.equal(root.AutoMovieArchetypeMatter, AutoMovieArchetypeMatter);
  assert.equal(root.AutoMovieArchetypeUnits, AutoMovieArchetypeUnits);
  assert.equal(root.AutoMovieArchetypeBar, AutoMovieArchetypeBar);
  assert.equal(root.AutoMovieArchetypeCluster, AutoMovieArchetypeCluster);
  assert.equal(root.AutoMovieArchetypeSketch, AutoMovieArchetypeSketch);
  assert.equal(root.AutoMovieArchetypeCord, AutoMovieArchetypeCord);
  for (const operation of ["coat", "attach", "ground", "ball", "slot", "course"] as const)
    assert.equal(typeof root.AutoMovieArchetypePart[operation], "function", operation);
});

test("the package entry disambiguates colliding primitive and template names", () => {
  assert.equal(root.AutoMovieArchetypeLocalFrame, AutoMovieArchetypeLocalFrame);
  assert.equal(root.AutoMovieArchetypeFrame, AutoMovieArchetypeFrame);
  assert.notEqual(
    root.AutoMovieArchetypeLocalFrame as unknown,
    root.AutoMovieArchetypeFrame as unknown,
  );
  assert.equal(root.AutoMovieArchetypeBar, AutoMovieArchetypeBar);
  assert.equal(root.AutoMovieArchetypeHandrailBar, AutoMovieArchetypeHandrailBar);
  assert.equal(root.AutoMovieArchetypeCord, AutoMovieArchetypeCord);
  assert.equal(root.AutoMovieArchetypeRopeLine, AutoMovieArchetypeRopeLine);
  assert.equal(root.AutoMovieArchetypeMirror, AutoMovieArchetypeMirror);
});

test("the package entry exports all 23 mechanism templates and excludes retired legacy symbols", () => {
  for (const name of [
    "AutoMovieArchetypeArticulatedBody",
    "AutoMovieArchetypeBranchingPlant",
    "AutoMovieArchetypeChain",
    "AutoMovieArchetypeContainer",
    "AutoMovieArchetypeCourse",
    "AutoMovieArchetypeEnclosure",
    "AutoMovieArchetypeFlex",
    "AutoMovieArchetypeFrame",
    "AutoMovieArchetypeGarmentBlock",
    "AutoMovieArchetypeHeldTool",
    "AutoMovieArchetypeKeyField",
    "AutoMovieArchetypeLeaves",
    "AutoMovieArchetypePosed",
    "AutoMovieArchetypeRotor",
    "AutoMovieArchetypeRunner",
    "AutoMovieArchetypeShell",
    "AutoMovieArchetypeSkin",
    "AutoMovieArchetypeSlides",
    "AutoMovieArchetypeTensionMechanism",
    "AutoMovieArchetypeTether",
    "AutoMovieArchetypeVesselHull",
    "AutoMovieArchetypeWayPassage",
    "AutoMovieArchetypeWheeledChassis",
  ] as const) {
    assert.equal(typeof root[name], "object", name);
  }
  const exported: Readonly<Record<string, unknown>> = root;
  for (const retired of [
    "AutoMovieArchetypeFamilies",
    "AutoMovieArchetypeDetail",
    "AutoMovieArchetypePaint",
    "AutoMovieArchetypeBand",
    "AutoMovieArchetypeDensity",
    "AutoMovieArchetypeFriction",
    "AutoMovieArchetypeMaterial",
    "AutoMovieArchetypeDrive",
    "AutoMovieArchetypeLimit",
    "AutoMovieArchetypePattern",
  ]) {
    assert.equal(exported[retired], undefined, `retired symbol ${retired} must not be exported`);
  }
});

test("the package root barrel loads without circular initialization errors", () => {
  assert.equal(root.AutoMovieArchetypeRopeStanchions.UNITS.length, "m");
  const stanchions = root.AutoMovieArchetypeRopeStanchions.part();
  assert.equal(stanchions.type, "assembly");
});
