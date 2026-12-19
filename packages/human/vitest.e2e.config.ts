import base from "../../config/vitest.config";
import { E2E_SUITES } from "./vitest.config";

// The prepared-skin, archive and digest suites run apart from the unit suite in
// the E2E host job and locally by `-t <name>` or a file path.
export default {
  ...base,
  test: { ...base.test, include: [...E2E_SUITES] },
};
