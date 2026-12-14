# Fitting

Fit only at keys, under [real-time evaluation](evaluation.md#solving-at-keys). Construct a key pose in closed form from its inputs when geometry determines it, or start a numerical fit from its entry state or a same-branch neighbor key. Admit every fitted key independently against all constraints, joint limits and clearance bounds.

Escalate fitting only as far as the coupling requires:

1. Direct closed-form geometry and analytic limb IK when the inputs determine the pose.
2. Partial free-DOF solve over only the remaining active variables, fixing underdetermined torso orientation, shoulder placement, roll or elbow swivel explicitly rather than assuming a target point alone determines them.
3. Local coupled-DOF optimization over the interacting joints or limbs.
4. Whole-body numerical optimization only when simultaneous constraints couple the trunk with multiple limbs or surfaces.

## Limbs

Fit each limb with the owning package's analytic two-bone IK where its assumptions hold.

Before posing, compare the root-to-target distance with the limb's reach. Outside the reach, apply [out of reach](../laws/effector-goals.md#out-of-reach).

When the root lowers, leans or steps, fit the affected limbs against the same supports. Evaluate balance only over the active interval of a staged physical outcome or an explicit request.

## Swivel

Take each elbow's and knee's swivel from its [pole](../laws/effector-goals.md#swivel-poles), never from a search.

The natural swivel of a free reach follows Kim, Li, Milutinović and Rosen (2012, Eq. 15). Let `f` run from the center of the head to the wrist, and `f′` be `f` less its component along the shoulder-to-wrist axis `n`. The elbow points from the elbow circle's center along `f′`.

Measure the swivel by the stereographic SEW angle (Elias and Wen 2024, Eqs. 26-29), with `e_r` pointing down and `e_t` inside the thorax. A hanging arm then has a defined swivel, and the singular direction lies where no wrist reaches. Express each pole as a direction and convert it through the same angle.

Kim's direction serves free reaches beyond the forearm's length from the shoulder, the range of its Lemma 3.1. A wrist goal on the head, face, neck or shoulder, or nearer the shoulder than that, is placed relative to the body. Its act declares its own pole, as rigs require (ozz `IKTwoBoneJob`, Maya's rotate-plane solver). Where a free reach's `f′` vanishes, its swivel is undefined: refuse the key unless the act declares a pole.

Then take the admissible swivel nearest the pole's (Tolani, Goswami and Badler 2000). An admissible swivel keeps the joint limits and clears the body within the skin's give. Refuse the key when no swivel is admissible.

When neighboring keys take swivels on different admissible arcs, certify the swivel curve between them under [curves between keys](evaluation.md#curves-between-keys), or refuse the later key.

## Fit order

Fit supports, including hands on a held bar, before reaching limbs. Recheck previous contacts after each fit. Fit limbs resting on one another in dependency order.

## Supports and grips

Derive a support fit from the contact points, the rig's segment lengths and joint limits, and the outer surfaces that must clear.

Prepare the offset inverse(hand) · object at grip closure, constant until release. For placement, derive the hand goal from the object's target pose and that offset. At each sample, read the held object's world pose from the holding hand's displayed pose and the offset.

When support and a fixed grip share a key, check both on the same fitted pose. Verify grip position, orientation and clearance before [planning a path](evaluation.md#solving-at-keys).

## Searches

A primitive that must search, such as a whole-body fit at a support key, measures each trial after the joint limits apply. Otherwise it settles on a pose the body cannot take.

Bound coarse discovery over an axis or candidate space to a fixed probe count before refining a bracketed region, and refine no finer than the refinement resolution in `AutoMovieEngineFilmTolerance`. Never subdivide an unbracketed infeasible interval exponentially.
