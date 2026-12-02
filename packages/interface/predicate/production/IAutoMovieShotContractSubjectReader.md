# src/production/IAutoMovieShotContractSubjectReader.ts#IAutoMovieShotContractSubjectReader

## @evidence contracts/development/common.md#meaningful-documentation

The contract describes how duplicate identifiers, object-motion overrides and posed roots determine a subject's placement. Prepared selectors read shot-local seconds. Missing references fail through the grading boundary instead of yielding guessed coordinates.

## @evidence contracts/development/design.md#principled-representation

Node, formation and performance methods expose borrowed compiled records. Joint angles use the humanoid bone and axis types from the shot predicate variant. World points use the existing vector representation. Camera subjects separate placement from boxing so a failed world box can leave the subject counted as resolved.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Shot contract grading is the consumer. It asks for scalar joint angles, spatial points, a shared sample of two points for distance, and the ordered placement and boxing of required camera subjects. The camera reader returns only the boxing operation because the grade needs the successful placement as a decision boundary and does not report that subject's transform.
