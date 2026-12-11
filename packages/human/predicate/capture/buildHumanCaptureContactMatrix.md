# src/capture/buildHumanCaptureContactMatrix.ts#buildHumanCaptureContactMatrix

## @evidence contracts/development/common.md#meaningful-documentation

The subject binds a prepared skin, its render instance and camera. Each second selects one view. Contact marks follow the named actor. Findings report crossings, areas in square metres, depth in metres and elapsed milliseconds. Invalid poses throw the instance’s reason.

## @evidence contracts/development/implementation.md#principled-implementation

The probe and player both resolve speech joints before applying expression targets. Dominant joints, lining and anatomical parts define region pairs. The judge permits a press only within the film self-contact tolerance. GPU readback uses each piece’s source indices to compare the same vertices within one micrometre. The capture’s inspection renderer measures the first view. Distinct film times preserve each placement cost when the audit combines adjacent findings.

## @evidence contracts/development/implementation.md#efficient-algorithms

A subject prepares its triangle hierarchy once. It retains one posed surface, refitting when the shown pose changes. Different views share the surface and GPU comparison. Disposal releases the readback target, probe and borrowed scene through the caller’s callback.

# src/capture/buildHumanCaptureContactMatrix.ts#IMeasured

## @evidence contracts/development/common.md#meaningful-documentation

The held sample stores metre positions, per-pair measurements, verdicts and elapsed placement time. GPU comparison is available only after drawing a corrected skin.

## @evidence contracts/development/design.md#principled-representation

The probe gathers the body and its parts in the same order as the triangle query. Its measured pairs feed the judge. Changing poses clears the sample before another view can use it.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Marks consume the gathered positions and judged triangles. Inspection reads the same verdicts and timings. One retained sample bounds storage independently of the number of views.
