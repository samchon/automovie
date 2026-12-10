# src/architecture/IAutoMovieBuiltRoute.ts#IAutoMovieBuiltRoute

## @evidence contracts/development/common.md#meaningful-documentation

A route needs a positive clearance radius in metres and a nonnegative headroom requirement. Each endpoint space id must exist. Admitted dimensions allow both endpoints to be checked independently on available walkable surfaces.

## @evidence contracts/development/design.md#principled-representation

The validation discriminator separates a route with ordered legs and 3D waypoints from findings. Invalid dimensions carry the constraint domain and the refused input value. Endpoint and connectivity findings preserve their geometric cause.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Callers can use the waypoint list for motion or crowd travel. Route errors reuse the public finding contract and retain the reached frontier used to diagnose the route.
