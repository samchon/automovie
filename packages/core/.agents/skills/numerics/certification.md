# Certification

A branch on a computed sign is only as reliable as that sign. Floating-point evaluation near zero can return either sign, so a predicate whose answer changes topology, contact or admission needs a certified sign or an enclosure that excludes zero.

## Exact signs

Every finite binary64 value is a dyadic rational $x=m\cdot2^{e}$ with integer $m$. Decompose each factor, multiply significands and add exponents, then shift all products to their least common exponent. The integer sum then has the exact sign of

```math
\sum_k \prod_j x_{kj}.
```

Use this for orientation, side and coincidence tests whose operands are finite inputs. To save work, evaluate in ordinary arithmetic first and accept that sign only when an error bound proves it. Otherwise compute it exactly.

## Enclosures

Round each interval operation outward to the adjacent representable value, so the result contains the exact one. With $\nabla$ and $\Delta$ rounding down and up:

```math
[a,b]\cdot[c,d]\subseteq\left[\nabla\min(ac,ad,bc,bd),\ \Delta\max(ac,ad,bc,bd)\right].
```

A polynomial in Bernstein form lies within the range of its coefficients over its interval. Subdivide to tighten the bound.

## Roots on an interval

Isolate distinct roots before refining them. Convert coefficients to exact integers, take the square-free part and count sign changes $V$ of its Sturm sequence. When neither endpoint is a root, the number of distinct roots in $(a,b)$ is

```math
V(a)-V(b).
```

Seed narrow intervals from closed-form estimates and keep each only when the count certifies it. Split the widest uncertain interval next. When the split budget runs out, return an unknown result. Exhausted search is neither a root nor proof of its absence.

## Claims

State which parts of a verdict are certified, which rest on a budget and which were skipped. Keep the witness, such as the violating point, time or interval, with every refusal.

Test a predicate on adjacent representable values on both sides of its threshold, with signed zeros, extreme exponents and degenerate configurations such as collinear, coincident and tangent inputs. Compare against exact arithmetic or exhaustive small cases.
