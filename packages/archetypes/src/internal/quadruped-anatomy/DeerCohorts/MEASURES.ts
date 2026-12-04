import type { Name } from "./Name";
import type { IMeasures } from "./IMeasures";

/**
 * 1995 Table3 body centimetres converted to metres, weights retained in
 * kilograms.
 */
export const MEASURES: Readonly<Record<Name, Readonly<IMeasures>>> = {
  "boso-adult-male": { withers: 0.836, girth: 0.92, body: 0.882, mass: 60.4 },
  "boso-adult-female": {
    withers: 0.74,
    girth: 0.788,
    body: 0.803,
    mass: 39.5,
  },
};
