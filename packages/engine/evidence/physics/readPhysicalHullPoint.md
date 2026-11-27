# src/physics/readPhysicalHullPoint.ts#readPhysicalHullPoint

## @evidence contracts/development/common.md#meaningful-documentation

Reads signed distance in the input point set's local frame. Full mode also returns the nearest surface point and normal. The point set must span a volume.

## @evidence contracts/development/implementation.md#principled-implementation

Builds the convex hull of the submitted points, then delegates to the shared face-and-edge query. Hull admission and the scalar or full contact mode follow those owners' contracts.

## @evidence contracts/development/implementation.md#efficient-algorithms

This entry constructs the supporting faces from the point set per call. It passes that hull to the shared query for one plane scan and the required facing-edge tests. Callers with an existing hull can prepare repeated scalar reads through physicalHullNearest.prepare.
