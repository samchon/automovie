import base from "../config/vitest.config";
import { SCENE_SIMULATIONS } from "./vitest.config";

// The full-scene take and check simulations run apart from the unit suite, in
// CI by shards and locally by `-t <name>` or a file path.
export default {
  ...base,
  test: { ...base.test, include: [...SCENE_SIMULATIONS] },
};
