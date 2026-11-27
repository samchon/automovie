# src/physics/readPhysicalHullFacesPoint.ts#readPhysicalHullFacesPoint

## @evidence contracts/development/common.md#meaningful-documentation

Reads the distance to a volumetric hull from a point in the hull's local frame. The full overload also returns the nearest surface point and the normal. The scalar overload returns distance alone.

## @evidence contracts/development/implementation.md#principled-implementation

Inside the hull, the deepest supporting-plane value gives signed distance and its plane projection. Outside, a point projected into a facing polygon uses that plane. Otherwise the query compares clamped projections on boundary edges of the facing polygons. The full path uses the hull tolerance when choosing the returned normal.

## @evidence contracts/development/implementation.md#efficient-algorithms

Borrows the hull's packed planes and edges when present. Otherwise it packs those arrays once for the call. The query scans the supporting planes and the visited facing polygons' edges, using one distance slot per face and allocating contact records only when requested.

# src/physics/readPhysicalHullFacesPoint.ts#readPhysicalHullFacesPoint.prepare

## @evidence contracts/development/common.md#meaningful-documentation

Prepares scalar signed distances for changing points in the fixed hull's local frame. The caller keeps the supporting geometry unchanged for the reader's lifetime.

## @evidence contracts/development/implementation.md#principled-implementation

The returned function uses the one-shot query's plane and edge comparisons in scalar mode. Each call overwrites the face-distance slots before any edge reads use them.

## @evidence contracts/development/implementation.md#efficient-algorithms

The returned reader owns the packed geometry when the hull does not already supply it, and one distance slot per face. Each query reuses both and returns one number.
