# src/physics/IAutoMovieProjectileFirstContact.ts#IAutoMovieProjectileFirstContact.ICollider

## @evidence contracts/development/common.md#meaningful-documentation

The collider contract names the fixed plane when available, the world segment and launch-relative clock for witnesses, and the units and bounds its optional motion and departure readers certify.

## @evidence contracts/development/design.md#principled-representation

Each collider has a required nearest-surface query. Exact signed separation and speed bounds are optional because other colliders may only offer a witness. Departure certificates use the contact resolver's declared result variants and apply only to an explicitly resolved initial touch.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The contact sweep consumes the scalar distance during its search and asks for the nearest witness at the accepted hit. A declared plane permits the closed-form case. A departure reader provides the proof of an outward prefix only for a collider that can certify one.

# src/physics/IAutoMovieProjectileFirstContact.ts#IAutoMovieProjectileFirstContact.IDepartureReader

## @evidence contracts/development/common.md#meaningful-documentation

The callable accepts the launch, extent and initial-contact record and returns a certificate when it can prove departure. The optional preparation takes the launch and extent before the initial contact is read.

## @evidence contracts/development/design.md#principled-representation

The callable and its prepared reader return the same resolver certificate union or `undefined`. The sample-dependent initial contact remains the last input, carrying the admissible time span and live gap reader.

## @evidence contracts/development/design.md#minimal-and-owned-surface

An authored custom collider can provide the direct certificate callback. A built-in collider supplies its prepared reader so a sweep can bind the flight and extent once. The stage is attached to the same callback, so choosing a different callback on a copied collider also chooses its preparation behavior.
