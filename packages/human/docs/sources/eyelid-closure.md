# Eyelid closure

## Identifying the two edges

The [mGear a7dd1292 eyelid solver](https://github.com/mgear-dev/mgear/blob/a7dd1292/release/scripts/mgear/core/facial/eyelid_solver.py#L185-L217) labels its two paths by their interior mean height in the eye frame. Human uses the elevations at the pupil instead. This requires an open rest pose and measures the same quantity the angular stop consumes.

The posterior loop splits at the lateral extrema. Its triangle order gives no upper or lower label. Reflection can change which path comes first. Intersect both paths with the plane through the globe centre normal to the lateral axis. [Three.js r187, Plane.intersectLine](https://github.com/mrdoob/three.js/blob/r187/src/math/Plane.js#L216-L244) solves the segment parameter from the plane equation under the [MIT licence](https://github.com/mrdoob/three.js/blob/r187/LICENSE).

With endpoints A and B and pupil plane Z = C, the fraction is (C − A.z) / (B.z − A.z). Use one half-open interval per segment so a pupil falling on a vertex supplies one intersection. Interpolate the position before taking the elevation about the globe centre. The larger elevation identifies the upper edge. Their positive difference gives the closure angle on this skin. This assumes a single anterior crossing of each path over the pupil. A point cloud without an indexed aperture can only approximate that opening from the carried shares.

## Sharing the opening

[mGear a7dd1292](https://github.com/mgear-dev/mgear/blob/a7dd1292/release/scripts/mgear/rigbits/facial_rigger/eye_rigger.py#L550-L609) drives a common intermediate curve from the two rest curves. A single blink height and its complement control the weights. The [MIT licence](https://github.com/mgear-dev/mgear/blob/a7dd1292/LICENSE) covers the Maya implementation. Human applies the interpolation to the directions about the globe centre.

For a corresponding pair let U and L be the rest elevations and b the share of the opening travelled by the upper lid. Both lids approach U + b(L − U). The target lies below their mean by (b − ½)(U − L). In particular a narrow flank needs less travel than the centre even when both have the same distance to the canthus.

The [measured helper rotations](metahuman-face-rig.md) supply a provisional b. Divide the upper flexion by the signed difference of upper and lower flexions in the blink. Treating this ratio as constant across the aperture is an estimate. The opening and its midpoint are independent controls. The contribution to common pitch already present in the intermediate curve must be subtracted at the pupil before applying a separate rotation for gaze.

## Rounding at the stop

[PBRT 4e, section 6.8](https://pbr-book.org/4ed/Shapes/Managing_Rounding_Error) treats a computed point as an interval when a second operation must remain on a known side of its surface. The [implementation at 20e41fd8](https://github.com/mmp/pbrt-v4/blob/20e41fd83789f12550e2c31b2047898c9e20e46c/src/pbrt/util/transform.h#L125-L156) propagates absolute errors through the rows of a transformation. Its [rounding factor](https://github.com/mmp/pbrt-v4/blob/20e41fd83789f12550e2c31b2047898c9e20e46c/src/pbrt/util/float.h#L182-L188) for n roundings is nu / (1 − nu), with u half the spacing above one. The code uses the [Apache 2.0 licence](https://github.com/mmp/pbrt-v4/blob/20e41fd83789f12550e2c31b2047898c9e20e46c/LICENSE.txt).

The paired edges share a geometric target. The skin stores each side through a different inverse map and evaluates it with a different blend. Copying the initial target therefore does not ensure that the evaluated points remain ordered.

Human estimates the rounding scale from the eye centre's distance to the origin plus the equatorial radius. It counts four components of the initial affine product, three of the inverse linear product and four of the affine product in playback. This estimate omits conditioning of the blend and the individual roundings inside the shader. It gives no error bound for binary32 GPU skinning. Test the signed order after skinning, including all chords split by an extra sample.
