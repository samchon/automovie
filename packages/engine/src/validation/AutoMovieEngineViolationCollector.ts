import { ViolationCollector } from "../internal/validation-diagnostics/ViolationCollector";

/**
 * Mutable insertion-ordered finding storage shared by validation predicates.
 *
 * Push findings in traversal order with {@link push}, {@link warn} or the
 * range, direction, positivity and unit-quaternion checks, then read
 * {@link items} or fold them with {@link toValidation}.
 */
export class AutoMovieEngineViolationCollector extends ViolationCollector {}
