import { kindsOf } from "../authored-measures/kindsOf";
import type { CreateSwordShapesKind } from "./CreateSwordShapesKind";

/**
 * Every kind, for a caller that reads one at run time.
 */
export const CREATE_SWORD_SHAPES_KINDS: readonly CreateSwordShapesKind[] = kindsOf<CreateSwordShapesKind>(
  {
    longsword: true,
    armingSword: true,
    sabre: true,
    katana: true,
    rapier: true,
    dagger: true,
    knife: true,
  },
);
