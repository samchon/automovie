# Kinematics

## Closed forms

For upper and lower segment lengths $u,l>0$ and a reach $d$ clamped to $[\,|u-l|,\ u+l\,]$, the law of cosines gives the bend at the middle joint and the lift at the root:

```math
\cos\theta_\text{bend}=\frac{u^2+l^2-d^2}{2ul},\qquad
\cos\theta_\text{lift}=\frac{u^2+d^2-l^2}{2ud}.
```

Report whether the reach was clamped. A clamped solution is a usable pose for an unreachable target, not a success.

Validate segment lengths when preparing the solver and the reach at each call. Prepare per chain everything that does not depend on the target.

## Joint ranges

Give each joint constraint one reader. A range that depends on another angle, such as a rotation ceiling that rises with flexion, is read from that owner by every clamp, projection, score and validation. A second copy of the rule drifts.

## Iterative solves

Use an iterative solver only for the freedoms a closed form leaves open. Factor a symmetric positive-definite normal system with Cholesky decomposition, gated on a scaled Schur pivot, before falling back to general elimination. Stop as soon as the caller's admission predicate or the film tolerance holds.

Express every solver setting in the units of its variables and rows. Rescaling a trust region to other units is not a unit conversion: it changes how far one step can move a lever's end. Bound a step's largest displacement by the contact window the rows can see, or a step can jump past the contact the rows guard.
