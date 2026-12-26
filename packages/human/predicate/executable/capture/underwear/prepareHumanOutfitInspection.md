# src/executable/capture/underwear/prepareHumanOutfitInspection.ts#prepareHumanOutfitInspection

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

The inspection binds the layers selected on this instance. It requires the same declared coverage regions for every wearer's sports set. It neither places a vertex nor changes a fit. The appearance, measurements, pose name and camera never select exceptions.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The scene checks selection immediately before Three collects renderable objects. The layer check compares the current draw state with the fitted buffers, model transform and declared opacity. The original arrays must still supply three coordinates per position and one index per corner, without normalization. The draw range must contain every index. A replacement array can leave the attribute version unchanged. The fitted sphere in camera space must lie between both clip planes, including its radius in metres. If that bound cannot establish clearance, the capture reports the layer it cannot show. A complete report has positive measured area and zero unresolved and uncovered square metres in each region. The check introduces no geometric tolerance. It inspects each required layer once per draw and reads the region report on each new pose.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

The scene reuses the mount’s wearer binding. The prior scene callback runs first with the original camera and scene. A failure there prevents display and remains the cause of the inspection error. The outfit then checks the surfaces as selected by that callback and restores it on disposal. At each placement and draw, an appearance mesh must still have its original parent and a visible path to the same model. The check also reads the current camera mask and material visibility. A failed draw hides the entire root and identifies the pose and affected layer. A failed measurement keeps the original report as the error cause. No check reads wall time, randomness or a previous instance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

The synthetic tube in `buildHumanUnderwearMatrix.required.test.ts` exercises the scene callback under the capture passes. The tube in `buildHumanDressedMatrix.test.ts` checks a detached lash, reparented hair and a change to the camera mask. Verify the actual fit, drawing and seeking on unrelated builds once their coverage reports succeed.

- satisfied: false
