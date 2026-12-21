# Garment fitting

These checks apply to the fitting services that settle a garment cut on the wearer.

## Clearance

A trial during the solve may come closer to the skin than the required clearance, but it must never cross the skin.

## Support

Reactions computed on the solver's frozen contact planes cannot prove support at new contacts. Find the contacts again at the delivered pose. Solve for their compressive forces from the current normals and recompute any sliding friction from the current slip. Require the recovered forces to balance every free particle within the residual limit.

## Pressure

Without calibrated material response and contact forces, leave pressure unverified.

## Coverage witnesses

Clip a partially required skin face at the material boundary and choose interior witnesses from the clipped corners. A witness computed in the original triangle can lie outside the required patch.
