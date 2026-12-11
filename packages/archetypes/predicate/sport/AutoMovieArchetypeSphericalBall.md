# src/sport/AutoMovieArchetypeSphericalBall.ts#AutoMovieArchetypeSphericalBall.IParams

## @evidence contracts/development/common.md#meaningful-documentation

The scene may provide the normal restitution and rolling resistance of the ball on its playing surface. The existing sport profile supplies its own defaults when present.

## @evidence contracts/development/design.md#principled-representation

The two coefficients are independent ratios. The baseball profile takes the values for its scene's surface. An oblique surface pace measurement gives the ratio of overall speeds. [Brosnan et al., 2005](https://plantscience.psu.edu/research/centers/ssrc/documents/brosnan-2005.pdf)

## @evidence contracts/development/design.md#minimal-and-owned-surface

The producer records physical metadata on the existing ball body. The flight engine owns rebound and rolling.

# src/sport/AutoMovieArchetypeSphericalBall.ts#AutoMovieArchetypeSphericalBall.create

## @evidence contracts/development/common.md#meaningful-documentation

Creates the spherical geometry, sports dimensions and named grasp sites. Supplied range-checked contact coefficients feed the outgoing physical model.

## @evidence contracts/development/implementation.md#principled-implementation

The selected profile supplies the material and stock contact data. Each authored coefficient replaces its own field. Construction reports both coefficient ranges alongside any independent dimensional findings before geometry.

## @evidence contracts/development/implementation.md#efficient-algorithms

The producer builds one ball and passes the contact data through that construction.
