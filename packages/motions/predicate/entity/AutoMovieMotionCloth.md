# src/entity/AutoMovieMotionCloth.ts#AutoMovieMotionCloth.ICapsuleExchangeResult

## @evidence contracts/development/common.md#meaningful-documentation

Successful preparation yields an exchange with film-time cloth samples and the paired prop motion. Failed preparation yields a null value with the findings collected up to admission or integration failure.

## @evidence contracts/development/design.md#principled-representation

The shared result discriminant guarantees a playable plan only when the pinned patch, prop and every prepared step meet the declared constraints. The failed branch's null value represents the absence of a usable exchange.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Gallery consumes the shared result directly. Its refusal retains the constraint paths and its successful take samples the existing exchange plan.
