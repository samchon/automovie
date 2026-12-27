import { test } from "vitest";

import { assertTriple } from "../test/archetypes/assertTriple";
import { BAR_LAYS } from "./BAR_LAYS";

type Triple = readonly [number, number, number];

test.each(Object.entries(BAR_LAYS))("%s turns a site and a rod the way it says", (_, lay) => {
  assertTriple(turned(lay.site, [1, 0, 0]), lay.along, "+X of the site runs along the bar");
  assertTriple(turned(lay.site, [0, 1, 0]), lay.out, "+Y of the site looks outward");
  assertTriple(turned(lay.rod, [0, 1, 0]), lay.along, "+Y of the rod runs along the bar");
});

/** `v + 2 w (u x v) + 2 u x (u x v)` for the unit quaternion `(u, w)`. */
function turned([x, y, z, w]: readonly [number, number, number, number], v: Triple): Triple {
  const once: Triple = cross([x, y, z], v);
  const twice: Triple = cross([x, y, z], once);
  return [
    v[0] + 2 * (w * once[0] + twice[0]),
    v[1] + 2 * (w * once[1] + twice[1]),
    v[2] + 2 * (w * once[2] + twice[2]),
  ];
}

function cross(a: Triple, b: Triple): Triple {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
