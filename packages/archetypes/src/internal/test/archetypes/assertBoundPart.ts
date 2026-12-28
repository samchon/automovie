import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { types } from "node:util";

import type { IPartProducts } from "../part-changes/IPartProducts";
import { comparePartProducts } from "../part-changes/comparePartProducts";
import { nameInput } from "../part-changes/nameInput";
import { readPartProducts } from "../part-changes/readPartProducts";
import type { IWorkedPart } from "./IWorkedPart";

/** Metres, kilograms and kg m² within which a sum meets the value that was worked out by hand. */
const ROUNDING: number = 1e-9;

/**
 * A size as a number and as a named dimension of that value gives one part, in every product and
 * finding, and both give what was worked out by hand.
 */
export function assertBoundPart(
  unit: AutoMovieModelUnit,
  value: number,
  make: (size: IAutoMovieModelDeclaration.IBind<number, string>) => IAutoMoviePartAssembly,
  worked: IWorkedPart,
): void {
  const compiler = new AutoMovieCompiler({ brands: types });
  try {
    const literal = readPartProducts(compiler, make(value));
    const bound = readPartProducts(compiler, nameInput(make, unit, value));
    assert.deepEqual(literal.errors, []);
    // Only the draw itself tells that the size has a name.
    const { dimensions: _dimensions, ...products } = comparePartProducts(literal, bound);
    for (const [product, differences] of Object.entries(products))
      assert.deepEqual(differences, [], `${product} of the named size`);
    for (const [form, given] of Object.entries({ literal, bound })) assertWorked(form, given, worked);
  } finally {
    compiler.close();
  }
}

function assertWorked(form: string, given: IPartProducts, worked: IWorkedPart): void {
  const near = (actual: number | undefined, expected: number, what: string): void =>
    assert.ok(
      actual !== undefined && Math.abs(actual - expected) <= ROUNDING,
      `${form}: ${what} is ${actual} and not ${expected}`,
    );
  const meets = (actual: IAutoMovieVector3, [x, y, z]: readonly number[], what: string): void => {
    near(actual.x, x!, `${what} x`);
    near(actual.y, y!, `${what} y`);
    near(actual.z, z!, `${what} z`);
  };
  const { weight, sites } = given;
  assert.ok(weight !== null && sites !== null, `${form}: no mass or no sites`);
  near(weight.mass, worked.mass, "mass");
  if (worked.center !== undefined) meets(weight.centerOfMass, worked.center, "center of mass");
  for (const [moment, expected] of Object.entries(worked.inertia ?? {}))
    near(weight.inertia[moment as keyof typeof weight.inertia], expected, `inertia ${moment}`);
  for (const [id, { at, out }] of Object.entries(worked.sites)) {
    const [site, ...others] = sites.filter((place) => place.id === id);
    assert.ok(site !== undefined && others.length === 0, `${form}: ${id} does not stand once`);
    meets(site.frame.translation, at, id);
    meets(
      AutoMovieGeometryQuaternion.rotateVector(site.frame.rotation, { x: 0, y: 1, z: 0 }),
      out,
      `${id} out`,
    );
  }
}
