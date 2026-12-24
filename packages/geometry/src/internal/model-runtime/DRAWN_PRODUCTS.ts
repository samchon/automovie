import { MODEL_CONTENTS } from "./MODEL_CONTENTS";
import { MODEL_PRODUCTS } from "./MODEL_PRODUCTS";

/** The products that every drawing has, whatever kind of declaration it is of. */
export const DRAWN_PRODUCTS: readonly string[] = [
  ...Object.keys(MODEL_PRODUCTS),
  ...Object.keys(MODEL_CONTENTS),
];
