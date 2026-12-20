import { validateUniqueBy as internalValidateUniqueBy } from "../internal/validation-diagnostics/validateUniqueBy";
import { validateExpression as internalValidateExpression } from "../internal/validation-shared/validateExpression";
import { validateRange as checkRange } from "../internal/validation-diagnostics/validateRange";
import { validateColor as internalValidateColor } from "../internal/validation-diagnostics/validateColor";
import { UNIT_QUATERNION_EPSILON as internalUNIT_QUATERNION_EPSILON } from "../internal/validation-diagnostics/UNIT_QUATERNION_EPSILON";
import { violation as internalViolation } from "../internal/validation-diagnostics/violation";

/** Shared validation diagnostics operations. */
export namespace AutoMovieGeometryValidationDiagnosticsOperations {
  export const validateUniqueBy = internalValidateUniqueBy;
  export const validateExpression = internalValidateExpression;
  export const UNIT_QUATERNION_EPSILON = internalUNIT_QUATERNION_EPSILON;
  export const validateRange = checkRange;
  export const violation = internalViolation;
  export const validateColor = internalValidateColor;
}
